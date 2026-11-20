#!/usr/bin/env node
/**
 * Generate realistic demo itineraries for every trek and store them on
 * TrekDetail — the shared template users clone from.
 *
 *   node --env-file=.env scripts/generate-trek-itineraries.mjs            # dry run, 2 treks
 *   node --env-file=.env scripts/generate-trek-itineraries.mjs --write    # write, all treks
 *   node --env-file=.env scripts/generate-trek-itineraries.mjs --write --ids 100001,100004
 *
 * Idempotent: keyed by poiId, so re-running updates the same row.
 */
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import OpenAI from "openai";

const args = process.argv.slice(2);
const WRITE = args.includes("--write");
const FORCE = args.includes("--force");
const idsArg = args[args.indexOf("--ids") + 1];
const IDS = args.includes("--ids") && idsArg ? idsArg.split(",").map(Number).filter(Boolean) : null;
const LIMIT = IDS ? IDS.length : args.includes("--all") ? 0 : 2;
const LEAN = args.includes("--lean");
const CONC = Math.max(1, Number(args[args.indexOf("--concurrency") + 1]) || 1);

const MODEL = process.env.DEEPSEEK_MODEL || "deepseek-flash";
const prisma = new PrismaClient();

const BLOCK_TYPES = new Set(["note", "food", "stay", "transport", "place"]);

const iso = (d) => {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

function addDays(dateISO, n) {
  const d = new Date(`${dateISO}T00:00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
}

function coverFor(slug) {
  if (!slug) return null;
  const dir = path.join(process.cwd(), "public", "treks");
  for (const f of [`${slug}-1.webp`, `${slug}-2.webp`, `${slug}.webp`]) {
    if (fs.existsSync(path.join(dir, f))) return `/treks/${f}`;
  }
  return null;
}

/** Force everything into the canonical ItineraryDay shape. */
function normalize(days, { startDate, defaultLocation }) {
  return days
    .filter((d) => d && typeof d === "object")
    .map((d, i) => {
      const blocks = (Array.isArray(d.blocks) ? d.blocks : [])
        .filter((b) => b && typeof b === "object")
        .map((b, j) => {
          const type = BLOCK_TYPES.has(b.type) ? b.type : "note";
          const block = {
            id: `blk-${i + 1}-${j + 1}-${Math.random().toString(16).slice(2, 8)}`,
            type,
            title: String(b.title ?? "").trim() || "Detail",
          };
          if (b.desc) block.desc = String(b.desc);
          if (b.address) block.address = String(b.address);
          if (b.from) block.from = String(b.from);
          if (b.to) block.to = String(b.to);
          if (b.time) block.time = String(b.time);
          if (["plane", "bus", "car", "bike"].includes(b.mode)) block.mode = b.mode;
          return block;
        });

      return {
        id: `day-${i + 1}-${Math.random().toString(16).slice(2, 8)}`,
        day: i + 1,
        dateISO: addDays(startDate, i),
        title: String(d.title ?? `Day ${i + 1}`).trim(),
        desc: String(d.desc ?? "").trim(),
        location: String(d.location ?? defaultLocation ?? "").trim(),
        lat: Number.isFinite(Number(d.lat)) ? Number(d.lat) : 27.7172,
        lng: Number.isFinite(Number(d.lng)) ? Number(d.lng) : 85.324,
        elevation: String(d.elevation ?? "").trim(),
        blocks,
      };
    });
}

function buildPrompt(t, lean = false) {
  if (lean) {
    return `Write a concise, accurate day-by-day itinerary for a Nepal trek.

Trek: ${t.name} | ${t.durationDays} days | ${t.difficulty} | max ${t.maxAltitudeM} m
Route: ${t.startPoint} -> ${t.endPoint} | Region: ${t.region}

RULES
- EXACTLY ${t.durationDays} days. Day 1 travels from the city to the trailhead; the last day returns to that city.
- Use REAL place names on this route with realistic coordinates and elevations inside Nepal.
- Per day: ONE sentence of description, 1-2 blocks only.
  * first day: transport block (mode plane|bus|car, from, to, time)
  * last day: transport block back to the city
  * every day: a "stay" block naming the teahouse/lodge or village
- Keep it compact. No extra prose.

Return ONLY JSON:
{ "days": [ { "day": 1, "title": "...", "desc": "...", "location": "...", "lat": 27.7, "lng": 86.7, "elevation": "2,840m", "blocks": [ { "type": "transport", "title": "Flight to Lukla", "mode": "plane", "from": "Kathmandu", "to": "Lukla", "time": "06:30" } ] } ] }`;
  }

  return `You are a Nepal trekking operator writing a REAL day-by-day itinerary.

Trek: ${t.name}
Duration: exactly ${t.durationDays} days
Difficulty: ${t.difficulty}
Max altitude: ${t.maxAltitudeM} m
Start: ${t.startPoint}
End: ${t.endPoint}
Region: ${t.region}
Accommodation: ${t.accommodationType || "teahouse"}

RULES
- Return EXACTLY ${t.durationDays} days, day numbers 1..${t.durationDays}.
- Day 1 = arrival/travel to the trailhead; the last day = the return journey ending at ${t.endPoint}.
- Use real place names on this route (villages, passes, monasteries) with realistic coordinates inside Nepal.
- Realistic elevations; never jump more than ~800 m of sleeping altitude in one day.
- Every day gets 2-4 blocks, using ONLY these types: "transport", "stay", "food", "place", "note".
- TRANSPORT IS REQUIRED, not optional:
  * Day 1 MUST have a transport block for the outbound journey (flight or bus/car from the city to the trailhead).
  * The FINAL day MUST have a transport block for the return journey (flight or bus/car back to ${t.endPoint}).
  * Any road transfer between towns during the trek is also a transport block (mode bus|car).
  * The FINAL day must also carry the traveller back to the DEPARTURE CITY (Kathmandu or Pokhara, whichever the route starts from) — not just to the trailhead village — with the same mode (e.g. the Lukla flight back to Kathmandu).
  * A 14-day trek should therefore have at least 3 transport blocks.
  * transport: MUST include "mode" (plane|bus|car|bike), "from", "to", "time".
  * stay: title = lodge/teahouse, "address" = village.
  * food: title = realistic eatery or meal, "address" = village.
  * place: title = viewpoint/monastery/landmark, "address" = village.
  * note: one short practical tip.
- Descriptions: 1-2 sentences.
- "lat"/"lng" must be that day's sleeping location.

Return ONLY valid JSON:
{ "days": [ { "day": 1, "title": "...", "desc": "...", "location": "...", "lat": 27.7, "lng": 86.7, "elevation": "2,610m", "blocks": [ { "type": "transport", "title": "Flight to Lukla", "mode": "plane", "from": "Kathmandu", "to": "Lukla", "time": "06:30" } ] } ] }`;
}

async function main() {
  const treks = await prisma.trekDetail.findMany({
    where: IDS ? { poiId: { in: IDS } } : undefined,
    include: { poi: { include: { geo: true } } },
    orderBy: { poiId: "asc" },
    take: LIMIT || undefined,
  });

  if (!treks.length) {
    console.log("No treks matched.");
    return;
  }

  const client = new OpenAI({
    baseURL: "https://api.deepseek.com",
    apiKey: process.env.DEEPSEEK_API_KEY || "missing-key",
  });

  console.log(`model=${MODEL} treks=${treks.length} write=${WRITE}\n`);

  const processTrek = async (t) => {
    if (!FORCE && t.itinerary) {
      const why = t.itinerarySource?.startsWith("manual") ? "manual" : "already generated";
      console.log(`- skip ${t.poi.name} (${why}; pass --force to regenerate)`);
      return;
    }

    const input = {
      name: t.poi.name,
      durationDays: t.durationDays,
      difficulty: t.difficulty,
      maxAltitudeM: t.maxAltitudeM,
      startPoint: t.startPoint,
      endPoint: t.endPoint,
      region: t.poi.geo?.name ?? "Nepal",
      accommodationType: t.accommodationType,
    };

    try {
      const completion = await client.chat.completions.create({
        model: MODEL,
        messages: [
          { role: "system", content: "You output only valid JSON. No prose, no markdown." },
          { role: "user", content: buildPrompt(input, LEAN) },
        ],
        response_format: { type: "json_object" },
        temperature: 0.4,
      });

      const content = completion.choices[0]?.message?.content ?? "";
      const parsed = JSON.parse(content);
      const raw = Array.isArray(parsed?.days) ? parsed.days : [];
      const trimmed = raw.slice(0, t.durationDays);

      const days = normalize(trimmed, {
        startDate: iso(new Date()),
        defaultLocation: input.region,
      });

      const blocks = days.reduce((n, d) => n + d.blocks.length, 0);
      const transport = days.reduce(
        (n, d) => n + d.blocks.filter((b) => b.type === "transport").length,
        0
      );
      const cover = coverFor(t.poi.slug);
      const lastDayTransport = days[days.length - 1]?.blocks.filter((b) => b.type === "transport").length ?? 0;
      const warn = [
        raw.length !== t.durationDays ? `model gave ${raw.length} days, expected ${t.durationDays}` : null,
        transport === 0 ? "no transport blocks" : null,
        lastDayTransport === 0 ? "no return transport on the final day" : null,
      ]
        .filter(Boolean)
        .join("; ");
      const warnText = warn ? ` WARN(${warn})` : "";

      console.log(
        `- ${t.poi.name}: ${days.length} days, ${blocks} blocks (${transport} transport), cover=${cover ?? "derived"}${warnText}`
      );

      if (WRITE) {
        await prisma.trekDetail.update({
          where: { poiId: t.poiId },
          data: {
            itinerary: JSON.parse(JSON.stringify(days)),
            itinerarySource: `ai:${MODEL}`,
            itineraryGeneratedAt: new Date(),
            coverImage: cover,
          },
        });
        console.log(`  saved → poiId ${t.poiId}`);
      } else {
        console.log("  sample:", JSON.stringify(days[0], null, 2).split("\n").slice(0, 24).join("\n  "));
      }
    } catch (e) {
      console.error(`- ${t.poi.name}: FAILED ${e?.message ?? e}`);
    }
  };

  // Small worker pool: fast without tripping rate limits
  for (let i = 0; i < treks.length; i += CONC) {
    await Promise.all(treks.slice(i, i + CONC).map(processTrek));
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
