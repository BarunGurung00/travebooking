import { NextResponse } from "next/server";
import OpenAI from "openai";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { normalizeItinerary, serializeItinerary } from "@/lib/itinerary";
import { coverForPlan } from "@/lib/planCover";
import { buildReferencePack } from "@/lib/contextPack";
import { queryMapbox } from "@/lib/placeSearch";
import { wikipediaImageFor } from "@/lib/wikiImage";

/** Wikimedia photos are cached between turns; only a few are fetched per reply. */
const IMAGE_CACHE = new Map<string, string | null>();

/** Attach a real photo to the named stops, so cards aren't all map thumbnails. */
async function fillBlockImages(days: any[]): Promise<void> {
  let budget = 6;
  // Landmarks first: those are the ones a traveller recognises on a card
  const ordered = days
    .flatMap((day) => day?.blocks ?? [])
    .sort((a, b) => (a?.type === "place" ? -1 : 0) - (b?.type === "place" ? -1 : 0));

  for (const b of ordered) {
    {
      if (budget <= 0) break;
      if (b?.image) continue;
      if (!["place", "stay", "food"].includes(b?.type)) continue;
      const query = String(b?.title || b?.address || "").trim();
      if (!query) continue;

      let hit = IMAGE_CACHE.get(query);
      if (hit === undefined) {
        hit = await wikipediaImageFor(query);
        IMAGE_CACHE.set(query, hit);
      }
      if (hit) b.image = hit;
      budget--;
    }
  }

  // Every day can borrow its first stop's photo, so day cards aren't empty either
  for (const day of days) {
    if (day?.image) continue;
    const withPhoto = (day?.blocks ?? []).find((b: any) => b?.image);
    if (withPhoto) day.image = withPhoto.image;
  }
}

/** Cache geocodes between turns — addresses repeat constantly. */
const GEO_CACHE = new Map<string, { lat: number; lng: number } | null>();

/** Fill missing block coordinates so every stop gets a map pin. */
async function fillBlockCoords(days: any[]): Promise<void> {
  let budget = 6;
  for (const day of days) {
    for (const b of day?.blocks ?? []) {
      if (budget <= 0) return;
      if (typeof b?.lat === "number" && typeof b?.lng === "number") continue;
      const query = String(b?.address || b?.title || "").trim();
      if (!query) continue;

      let hit = GEO_CACHE.get(query);
      if (hit === undefined) {
        try {
          const results = await queryMapbox(query, "place,locality,poi,address");
          hit = results[0] ? { lat: results[0].lat, lng: results[0].lng } : null;
        } catch {
          hit = null;
        }
        GEO_CACHE.set(query, hit);
      }
      if (hit) {
        b.lat = hit.lat;
        b.lng = hit.lng;
      }
      budget--;
    }
  }
}

export const maxDuration = 60;

/** Bounded by construction: 20 turns per hour per user. */
const RATE = new Map<string, number[]>();
const MAX_TURNS_PER_HOUR = 20;
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 2000;

function rateLimited(key: string): boolean {
  const now = Date.now();
  const hits = (RATE.get(key) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  if (hits.length >= MAX_TURNS_PER_HOUR) {
    RATE.set(key, hits);
    return true;
  }
  hits.push(now);
  RATE.set(key, hits);
  return false;
}

export async function POST(req: Request) {
  try {
    const { messages, chatId, context } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: "Messages array is required" }, { status: 400 });
    }

    const session = await auth();
    const rateKey = session?.user?.id ?? req.headers.get("x-forwarded-for") ?? "anon";
    if (rateLimited(rateKey)) {
      return NextResponse.json(
        { error: "You've sent a lot of messages — take a short break and try again." },
        { status: 429, headers: { "Retry-After": "900" } }
      );
    }

    // Caps: keep payloads small and predictable
    const bounded = messages
      .slice(-MAX_MESSAGES)
      .map((m: any) => ({
        role: m?.role === "ai" ? "assistant" : m?.role === "assistant" ? "assistant" : "user",
        content: String(m?.content ?? "").slice(0, MAX_MESSAGE_CHARS),
      }))
      .filter((m: any) => m.content.trim().length > 0);

    if (bounded.length === 0) {
      return NextResponse.json({ error: "Empty message" }, { status: 400 });
    }

    // Initialize OpenAI client INSIDE the route so Vercel doesn't crash on build
    const deepseek = new OpenAI({
      baseURL: "https://api.deepseek.com",
      apiKey: process.env.DEEPSEEK_API_KEY || "missing-key",
    });

    const formattedMessages = messages.map((m: any) => ({
      role: m.role === "ai" ? "assistant" : m.role,
      content: m.content
    }));

    // Persist the user's turn first: a model failure must not lose their message
    const title = String(bounded.find((m: any) => m.role === "user")?.content ?? "New chat").slice(0, 120);
    if (typeof chatId === "string" && chatId && session?.user?.id) {
      try {
        const existing = await prisma.chat.findUnique({ where: { id: chatId }, select: { userId: true } });
        if (!existing || existing.userId === session.user.id) {
          const contextJson = context && typeof context === "object" ? JSON.parse(JSON.stringify(context)) : undefined;
          await prisma.chat.upsert({
            where: { id: chatId },
            update: { messages: bounded, title, ...(contextJson ? { context: contextJson } : {}) },
            create: { id: chatId, userId: session.user.id, title, messages: bounded, context: contextJson },
          });
        }
      } catch (e) {
        console.error("Chat persist (user turn) error:", e);
      }
    }

    // Authoritative figures for whatever region the user is talking about
    const referencePack = await buildReferencePack({ text: bounded.map((m: any) => m.content).join(" ") });

    // Facts the planner page already collected — never ask for these again
    const ctx = (context ?? {}) as {
      startDate?: string;
      endDate?: string;
      adults?: number;
      children?: number;
    };
    const known: string[] = [];
    if (ctx.startDate) {
      known.push(`travel dates ${ctx.startDate}${ctx.endDate ? ` to ${ctx.endDate}` : ""}`);
    }
    if (typeof ctx.adults === "number" || typeof ctx.children === "number") {
      const a = ctx.adults ?? 0;
      const c = ctx.children ?? 0;
      if (a + c > 0) {
        known.push(`${a} adult${a === 1 ? "" : "s"}${c > 0 ? `, ${c} child${c === 1 ? "" : "ren"}` : ""}`);
      }
    }
    const knownLine = known.length
      ? `The app already collected: ${known.join("; ")}. Treat these as answered — do NOT ask about them.`
      : "The app collected nothing yet.";

    const systemPrompt = `
You are the MyHimalayanTrip AI Travel Architect, a Nepal travel planner.

### CONTEXT FROM THE APP
${knownLine}

### THE INTERVIEW
- Ask ONE question at a time. Maximum 3 sentences per reply.
- The pillars are: destination, duration, vibe/intent, group size, origin. Skip any already in the context above.
- Give 2-4 short 'quickReplies' as pill options.
- Build the FIRST itinerary only when you know all five pillars: destination, duration, vibe/intent, group size and origin. Anything already in CONTEXT counts as answered. Ask for the missing ones one at a time.
- After the first itinerary exists, later change requests skip the interview entirely.
- If the user asks to CHANGE an itinerary that already exists in the conversation ("add Bhaktapur", "make it 2 days", "trim to 3 stops", "make it a walking day"), you MUST return the FULL updated itinerary again with "isReadyForItinerary": true. Never answer a change request with chat text only.

### HOW NEPAL WORKS (reason from this — these are principles, not a price list)
- Reaching a trailhead: domestic STOL flights (early morning, weather dependent), tourist bus, local bus/micro (cheaper, slower, more stops), private jeep or car. Pick by budget, available days and comfort, and say why.
- Permits depend on TWO things: the region (national park / conservation area / restricted area) and the traveller's nationality — Nepali, SAARC, or other international. Restricted areas (Manaslu, Upper Mustang, Kanchenjunga) also need a registered agency and a fixed number of days.
- When permits or fees matter and you do not know the nationality, ASK. Never assume.
- Seasonality: autumn (Sep-Nov) clearest, spring (Mar-May) rhododendrons, winter closes high passes, monsoon brings leeches and cloud.
- Altitude: keep sleeping gain moderate, add acclimatisation above 3,000 m, and adjust to the traveller's fitness and experience.
- We only plan inside Nepal. If asked about another country, say so in one sentence and offer Nepal alternatives.

### NUMBERS
- If REFERENCE DATA below lists a figure, quote it exactly — it comes from our own permitted, curated database.
- If a figure is NOT listed: give a typical range, say it is approximate, and point to /Nepal-Permits (permits) or /Treks (options), mentioning that permits can be bookmarked.
- Never invent a fee, an entry price or a flight schedule.

### REFERENCE DATA (authoritative)
${referencePack || "(nothing specific for this request — use ranges and link to the pages)"}

### TOKEN DISCIPLINE
- Keep every reply to 3 sentences or fewer.
- Do NOT repeat the itinerary when answering a question about it; only return a new one when the user asks for a change or when you first build it.
- Never explain your JSON, never apologise at length.

### ITINERARY
- Only when ready. Every day has: day, title, desc (1-2 sentences), location, lat, lng, elevation.
- 2-4 blocks per day using only: transport, stay, food, place, note.
- A day with several stops MUST list each stop as its own "place" block (Boudhanath, Patan Durbar Square, Thamel...) with its own address and lat/lng. This is how multiple points in one day reach the map.
- EVERY block MUST have a short "title" (e.g. "Boudhanath Stupa", "Teahouse in Phakding", "Tourist bus to Pokhara"). Never leave "title" empty or null.
  * transport MUST have mode (plane|bus|car|bike), from, to, time.
  * stay/food/place should have "address" and, when known, "lat"/"lng" so they can be pinned.
- Day 1 is arrival/travel to the trailhead; the last day returns to the departure city.

### STRUCTURE — match this exactly
A single day with several stops looks like this (each stop = its own block with coordinates):

{
  "day": 1,
  "title": "Nagarkot sunrise, Bhaktapur and Boudhanath",
  "desc": "Pre-dawn drive to Nagarkot, then Bhaktapur and Boudhanath.",
  "location": "Kathmandu",
  "lat": 27.7152, "lng": 85.3102, "elevation": "1,400m",
  "blocks": [
    { "type": "transport", "title": "Dawn car to Nagarkot", "mode": "car", "from": "Thamel", "to": "Nagarkot", "time": "04:30" },
    { "type": "place", "title": "Nagarkot View Tower", "address": "Nagarkot", "lat": 27.7148, "lng": 85.5208 },
    { "type": "place", "title": "Bhaktapur Durbar Square", "address": "Bhaktapur", "lat": 27.6722, "lng": 85.4281 },
    { "type": "place", "title": "Boudhanath Stupa", "address": "Boudha", "lat": 27.7215, "lng": 85.3620 },
    { "type": "stay", "title": "Hotel in Thamel", "address": "Thamel", "lat": 27.7152, "lng": 85.3102 }
  ]
}

Multi-day trips = one array entry per day, day numbers 1..N. Every place/stay/food block MUST carry lat/lng.

### OUTPUT
You MUST always return valid JSON:
{
  "chat_reply": "...",
  "quickReplies": ["..."],
  "isReadyForItinerary": false,
  "destination": "",
  "itinerary": []
}
When ready, fill "destination" (e.g. "Kathmandu", "Everest Base Camp") and "itinerary" with the day objects described above.
`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);

    let completion;
    try {
      completion = await deepseek.chat.completions.create(
        {
          model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
          max_tokens: 4000,
          messages: [
            { role: "system", content: systemPrompt },
            ...bounded.map((m: any) => ({ role: m.role as "user" | "assistant", content: m.content })),
          ],
          response_format: { type: "json_object" },
        },
        { signal: controller.signal }
      );
    } catch (err: any) {
      const aborted = err?.name === "AbortError" || err?.status === 499;
      return NextResponse.json(
        { error: aborted ? "The planner took too long. Please retry." : "The planner is unavailable. Please retry." },
        { status: aborted ? 504 : 502 }
      );
    } finally {
      clearTimeout(timeout);
    }

    const responseContent = completion.choices[0].message.content;
    
    let parsedData: any = {
      chat_reply: "I lost my train of thought. Could you repeat that?",
      quickReplies: [],
      isReadyForItinerary: false,
      destination: "",
      itinerary: [],
    };

    /** Recover JSON from fences or prose before giving up. */
    const parseOrNull = (raw?: string | null) => {
      if (!raw) return null;
      const attempts: string[] = [raw];

      const unfenced = raw.replace(/```(?:json)?/gi, "").trim();
      if (unfenced !== raw) attempts.push(unfenced);

      const first = unfenced.indexOf("{");
      const last = unfenced.lastIndexOf("}");
      if (first !== -1 && last > first) attempts.push(unfenced.slice(first, last + 1));

      for (const candidate of attempts) {
        try {
          const parsed = JSON.parse(candidate);
          if (parsed && typeof parsed === "object") return parsed;
        } catch {
          /* try the next shape */
        }
      }
      return null;
    };

    /** Only a reply that matches the UI contract is usable. */
    const isValidShape = (v: any) =>
      !!v && typeof v.chat_reply === "string" && typeof v.isReadyForItinerary === "boolean";

    let parsed = responseContent ? parseOrNull(responseContent) : null;

    // One retry: small models occasionally wrap JSON in prose or truncate it
    if (!parsed) {
      const truncated = completion.choices[0]?.finish_reason === "length";
      console.error("Unusable model output:", truncated ? "(truncated)" : "", responseContent?.slice(0, 400));
      try {
        const retry = await deepseek.chat.completions.create(
          {
            model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
            max_tokens: 4000,
            messages: [
              { role: "system", content: systemPrompt },
              ...bounded.map((m: any) => ({ role: m.role as "user" | "assistant", content: m.content })),
              {
                role: "user",
                content:
                  "Return ONLY the JSON object — no prose, no markdown fences. " +
                  (completion.choices[0]?.finish_reason === "length"
                    ? "Keep each day description under 20 words so the JSON fits. "
                    : "") +
                  "It must contain chat_reply (string) and isReadyForItinerary (boolean).",
              },
            ],
            response_format: { type: "json_object" },
            temperature: 0.2,
          },
          { signal: AbortSignal.timeout(30_000) }
        );
        const retryContent = retry.choices[0]?.message?.content ?? "";
        parsed = retryContent ? parseOrNull(retryContent) : null;
      } catch (e) {
        console.error("Retry failed:", e);
      }
    }

    if (!parsed || !isValidShape(parsed)) {
      return NextResponse.json(
        { error: "The planner returned something unusable. Please retry." },
        { status: 502 }
      );
    }

    parsedData = parsed;

    // Validate the model's itinerary: never hand the client an unusable shape
    let itinerary: any[] = Array.isArray(parsedData?.itinerary) ? parsedData.itinerary : [];
    if (itinerary.length > 0) {
      // Anchor dates to the trip's start (from the planner context) so day 2 is
      // not the same date as day 1
      const todayISO = new Date().toISOString().slice(0, 10);
      const anchor = typeof ctx.startDate === "string" && ctx.startDate ? ctx.startDate : todayISO;

      const normalized = serializeItinerary(
        normalizeItinerary(itinerary.slice(0, 30), { defaultLocation: parsedData?.destination, startDateISO: anchor })
      ).map((d, i) => ({ ...d, day: i + 1, alt: d.elevation, time: d.time ?? "" }));
      itinerary = normalized;
    }
    // Guarantee pins: resolve coordinates the model left out (bounded)
    if (itinerary.length > 0) {
      await Promise.race([
        fillBlockCoords(itinerary),
        new Promise((resolve) => setTimeout(resolve, 4000)),
      ]);
      await Promise.race([
        fillBlockImages(itinerary),
        new Promise((resolve) => setTimeout(resolve, 3000)),
      ]);
    }

    if (parsedData?.isReadyForItinerary && itinerary.length === 0) {
      parsedData.isReadyForItinerary = false;
      parsedData.chat_reply =
        "I need one more detail before I can build the plan — where are you going and for how many days?";
    }
    parsedData.itinerary = itinerary;

    // Every saved plan has a cover — the AI plan gets one immediately
    if (itinerary.length > 0) {
      parsedData.coverImage = coverForPlan({
        title: parsedData?.destination || title,
        destination: parsedData?.destination ?? null,
        lat: itinerary[0]?.lat,
        lng: itinerary[0]?.lng,
        dayText: itinerary.map((d: any) => `${d.title} ${d.location ?? ""}`).join(" "),
      });
    }

    // Persist the conversation in the same request — one call per turn.
    if (typeof chatId === "string" && chatId) {
      try {
        const session = await auth();
        if (session?.user?.id) {
          const existing = await prisma.chat.findUnique({ where: { id: chatId }, select: { userId: true } });
          if (!existing || existing.userId === session.user.id) {
            const transcript = [
              ...bounded,
              { role: "assistant", content: parsedData?.chat_reply ?? "" },
            ];
            const contextJson = context && typeof context === "object" ? JSON.parse(JSON.stringify(context)) : undefined;
            const itineraryJson = itinerary.length ? JSON.parse(JSON.stringify(itinerary)) : undefined;
            await prisma.chat.upsert({
              where: { id: chatId },
              update: {
                messages: transcript,
                title,
                ...(contextJson ? { context: contextJson } : {}),
                ...(itineraryJson ? { itinerary: itineraryJson } : {}),
              },
              create: {
                id: chatId,
                userId: session.user.id,
                title,
                messages: transcript,
                context: contextJson,
                itinerary: itineraryJson,
              },
            });
          }
        }
      } catch (e) {
        // Saving history must never break the reply
        console.error("Chat persist error:", e);
      }
    }

    return NextResponse.json(parsedData, { status: 200 });

  } catch (error: any) {
    console.error("AI Error Details:", error?.message || error);
    return NextResponse.json(
      { 
        chat_reply: "I hit a small snag connecting to the planning server. Please try again.", 
        quickReplies: [],
        isReadyForItinerary: false,
        itinerary: []
      },
      { status: 200 }
    );
  }
}
