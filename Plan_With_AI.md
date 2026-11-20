# PlanWithAI — Architecture, Data & Behaviour

Everything from the planner page through AI chat, saving, editing and viewing an
itinerary. Read this before touching any part of the itinerary feature.

**Last updated:** 2026-11-20

---

## 1. Scope

One canonical itinerary exists. It can be created three ways, and every path
produces the **same data shape** so it can be viewed, edited, cloned and deleted
identically.

| Entry point | What happens |
|---|---|
| `/PlanWithAI` → prompt | AI interview → itinerary → chat pane → save |
| Trek page → **Personalize** | opens the editor on an **unsaved** copy of the trek's demo |
| `/PlanWithAI` → **Ready-made plans** | opens the editor on an **unsaved** sample trip |

> Nothing is written to the database until the user either **changes something**
> (→ draft) or presses **Save** (→ saved plan).

---

## 2. File map

```
app/
  PlanWithAI/
    page.tsx                     planner: prompt box, dates/travellers pills,
                                 recents, ready-made samples, chats drawer
    chat/[id]/page.tsx           the conversation + itinerary pane + map
  Profile/plans/
    page.tsx                     "My Saved Plans" (server) → PlanCard
    [id]/page.tsx                read-only view (server) → SavedPlanView
    [id]/edit/page.tsx           server loader (auth + prisma + normalise)
    [id]/edit/ItineraryEditorClient.tsx   the editor (all editing logic)
    new/edit/page.tsx            ?trek=<poiId> or ?sample=<slug>, writes nothing
  api/
    ai/chat/route.ts             DeepSeek call, prompt, persistence, images
    chats/route.ts               GET list · POST upsert
    chats/[id]/route.ts          GET one · DELETE (never touches the plan)
    plans/route.ts               GET list · POST create
    plans/[id]/route.ts          PUT update · DELETE
    plans/save/route.ts          AI-plan save (idempotent by sourceChatId)
lib/
  itinerary.ts                   normalise / serialise / sort (canonical shape)
  planCover.ts                   cover pools + region boxes (client-safe)
  planCoverServer.ts             cover resolution with fs checks (server only)
  stopImage.ts                   stop photo → Mapbox thumbnail → fallback
  placeSearch.ts                 Mapbox + Wikipedia merged place search
  wikiImage.ts                   Wikipedia lead image, HEAD-validated
  contextPack.ts                 REFERENCE DATA for the prompt (permits, transport)
app/components/
  plans/PlanCover · DayThumb · CoverPicker · ConfirmDelete · PlanCard
  plans/dayMarkers.ts            numbered day pins, stop dots, popups
  ai/ChatsDrawer.tsx             conversation list
  itinerary/*                    modals, block menu, reorder sheet, trek editor
app/data/
  ebc-itinerary.ts               canonical types + helpers (addDays, formatDayDate)
  sample-plans.ts                the four ready-made trips
```

---

## 3. Canonical data

### 3.1 Day and block

```ts
type Block = {
  id: string;
  type: "note" | "food" | "stay" | "transport" | "place";
  title: string;
  desc?: string;
  address?: string;
  from?: string; to?: string;              // transport
  mode?: "plane" | "bus" | "car" | "bike"; // transport
  time?: string;
  lat?: number; lng?: number;              // → map pin
  image?: string;                          // https photo (Wikimedia etc.)
};

type ItineraryDay = {
  id: string;
  day: number;                 // display label, 1..N
  dateISO: string;             // "2026-11-20" — the only date stored
  title: string;
  desc: string;
  time?: string;
  location: string;
  lat: number; lng: number;    // the day's own pin
  elevation: string;
  blocks: Block[];
  image?: string;              // day photo (derived from its first stop photo)
  isDeleted?: boolean;
};
```

Rules:

- `dateISO` is derived from the trip's start date; display strings are computed
  with `formatDayDate()`. Never store "Nov 20".
- `day` is a **label**, `id` is identity. Deleting/restoring/reordering renumbers
  labels but keeps ids.
- Every renderer (chat, view, editor) reads this shape — nothing else.

### 3.2 Database

```
Chat
  id, userId, title, messages Json, context Json?, itinerary Json?,
  planId?, createdAt, updatedAt

SavedPlan
  id, userId, title, itinerary Json,
  startDate, destination, description, coverImage (MediumText),
  status ("draft" | "saved"), sourceTrekPoiId?, sourceChatId?,
  contextSummary?, createdAt, updatedAt

TrekDetail          itinerary Json (shared demo), coverImage,
                    itinerarySource, itineraryGeneratedAt
```

`Chat.itinerary` and `SavedPlan.itinerary` hold the **same** day array.

---

## 4. Request lifecycle

### 4.1 Planner → chat

```ts
chatId  = crypto.randomUUID();
localStorage["mht_prompt_<id>"]   = query;
localStorage["mht_chat_ctx_<id>"] = { startDate, endDate, adults, children };
router.push(`/PlanWithAI/chat/${chatId}`);
```

### 4.2 A turn

```
POST /api/ai/chat
{ chatId, context, messages: [ …last 12, each ≤2000 chars… ] }
```

Server, in order:

1. `auth()` → rate limit (20 turns/hour/user) → `429 + Retry-After`.
2. Persist the **user's turn** first (so a failure never loses it).
3. `buildReferencePack()` → permits from `Permit` + transport legs for the region.
4. Build the system prompt (policy + context as facts + reference data).
5. DeepSeek `deepseek-flash`, `max_tokens: 4000`, 45 s abort.
6. Parse → **repair** (strip fences, slice `{…}`) → retry once on failure or on
   `finish_reason === "length"` → validate shape (`chat_reply` string,
   `isReadyForItinerary` boolean) → else `502`.
7. Normalise itinerary: renumber, anchor dates to `context.startDate`, cap 30 days,
   fill block titles, geocode missing coordinates (max 6), fetch stop photos
   (max 6, Wikimedia, HEAD-validated), derive `day.image`.
8. Derive `coverImage` for the plan.
9. Append the assistant reply to `Chat.messages`, store `itinerary` + `context`.
10. Respond:

```json
{ "chat_reply": "…", "quickReplies": ["…"],
  "isReadyForItinerary": true, "destination": "Pokhara",
  "coverImage": "/images/pokhara.jpg",
  "itinerary": [ /* ItineraryDay[] */ ] }
```

**One call per turn.** No polling, no prefetch. Opening a chat is 0 calls (data
comes from the DB), the chats drawer is 1 call when opened, saving is 1 call.

### 4.3 Client states

```
coach state ──(user answers)──► coach state ──(isReadyForItinerary)──► itinerary
```

The right pane changes **only** when an itinerary exists. Thinking feedback lives
in the chat as an animated bubble (stages advance on a timer — no extra calls).

---

## 5. The prompt

Policy lives in the prompt; **numbers come from data**.

```
### CONTEXT FROM THE APP   facts already collected — never ask again
### THE INTERVIEW          one question at a time; first plan only after all
                           five pillars (destination, duration, vibe, group,
                           origin); later change requests skip the interview
### HOW NEPAL WORKS        transport modes, permit logic by nationality,
                           seasonality, altitude principles (guidance, not prices)
### NUMBERS                quote REFERENCE DATA exactly; otherwise a range +
                           "approximate" + link to /Nepal-Permits or /Treks
### REFERENCE DATA         injected per request from the Permit table
### SCOPE                  Nepal only; decline other countries politely
### TOKEN DISCIPLINE       ≤3 sentences, don't repeat an unchanged itinerary
### ITINERARY              day + block schema, multi-stop days, lat/lng required
### STRUCTURE              a worked JSON example of one day with several stops
### OUTPUT                 strict JSON contract
```

`lib/contextPack.ts` detects the region from the conversation and returns e.g.

```
Permits for this region:
- Annapurna Conservation Area Permit (ACAP) — Foreign NPR 3,000, SAARC NPR 1,000
- E-TIMS Registration — Individual (FIT) NPR 2,000, Group NPR 1,000
Typical transport:
- Kathmandu–Pokhara: tourist bus 6–7 h · private car 5–6 h · flight 25 min
```

Change a fee in the `Permit` table and the assistant quotes the new number — no
prompt edit, no redeploy.

---

## 6. Saving, editing, viewing

| Action | Endpoint | Notes |
|---|---|---|
| AI plan save | `POST /api/plans/save` | idempotent by `sourceChatId`: re-saving updates the same plan |
| Create from editor | `POST /api/plans` | optional `trekPoiId` → reuse existing copy |
| Update | `PUT /api/plans/[id]` | accepts `status`; promotes a draft to saved |
| Delete | `DELETE /api/plans/[id]` | owner only, does not touch chats |
| Chat list | `GET /api/chats` | drawer only |
| Delete chat | `DELETE /api/chats/[id]` | **plans are never deleted** |

Draft lifecycle:

1. Unsaved new plan (`id: "new"`) → first real change (1.2 s debounce) creates a
   **draft** row; the id is remembered per scope (`mht_newplan_id_<scope>`).
2. Local draft key is scoped (`mht_edit_draft_<scope|planId>`), so one plan's
   draft can never load into another.
3. On open, **the DB wins** if it is newer than the local copy (`updatedAt` vs
   `savedAt`); the losing copy is discarded, never merged.
4. **Save Changes** → `status: "saved"`, local draft cleared.

---

## 7. Images

Every image goes through one chain, so nothing renders blank:

```
day/stop photo (block.image, day.image — Wikimedia, stored in the itinerary)
  → Mapbox static thumbnail of the coordinates   (always works)
  → region photo (public/treks)
  → /images/default-cover.svg
```

- **Plan cover** (`lib/planCoverServer.ts`): chosen photo → first stop photo →
  region photo *if the file exists* → Mapbox thumbnail of day 1 → artwork.
- **Stop photos** are written by the AI route (max 6/reply, cached in memory,
  HEAD-validated) and can be changed by the user.
- **Changing photos**: the editor's day thumbnail and each POI photo open
  `PhotoEditor` (URL, "use map image", reset), writing `day.image` / `block.image`.

---

## 8. Maps

- Day pins: circled number; multiple days at one location collapse to `1·12`.
- Selected day → sky pin with ring; stops of that day → smaller numbered dots.
- Tap a pin → popup with day/stop name; tap a stop card → the map flies to it.
- A dashed line joins the visible day's stops in visiting order.
- Layers are added only after `map.isStyleLoaded()` (else `once("load")`).
- If WebGL/token fails, the map shows a message instead of breaking the page.

---

## 9. Limits and failure behaviour

| Guard | Value |
|---|---|
| Messages sent per turn | last 12 |
| Message length | 2,000 chars |
| Reply tokens | `max_tokens: 4000` |
| Itinerary length | 30 days |
| Photo / geocode fetches | 6 each per turn |
| Server timeout / client timeout | 45 s / 50 s |
| Rate limit | 20 turns/hour/user (`Retry-After: 900`) |

| Failure | What the user sees |
|---|---|
| Invalid or truncated JSON | one repair retry → `502` → failed bubble + **Retry** |
| Provider 5xx / timeout | `502` / `504` → Retry |
| Rate limited | `429` → "take a short break" |
| Session expired | `401` → redirect to `/login?next=…` |
| Save fails | error text in the bubble; draft kept |
| Chat open in two tabs | amber banner |
| Missing image | next item in the chain |
| Model says "ready" with 0 days | downgraded, asks for the missing detail |

---

## 10. Known gaps

1. **Destination photos are missing** — `public/images/{kathmandu,pokhara,chitwan,everest,annapurna}.jpg`. Until they exist, covers fall back to Mapbox thumbnails.
2. **No auto-draft for an abandoned chat** — a generated plan is lost if the tab closes before Save.
3. **No Stop button** during a request (only the 50 s timeout).
4. **429 wait not shown** — `Retry-After` is sent but the UI says "take a short break".
5. **POI photos come from Wikimedia, not your `Poi` rows** — there is no `Poi.imageSrc` column yet.
6. `POST /api/plans/from-trek` still exists but the client now uses `POST /api/plans`.

---

## 11. Extending it

- **Add knowledge**: add to `REGION_PERMITS` / `TRANSPORT_LEGS` in
  `lib/contextPack.ts` — no prompt change.
- **Add a sample trip**: append to `SAMPLE_PLANS` in `app/data/sample-plans.ts`
  (slug, title, summary, cover, days).
- **Regenerate a trek demo**: `node --env-file=.env scripts/generate-trek-itineraries.mjs --write --ids <poiId>` (`--force` to overwrite).
- **Change limits**: `MAX_MESSAGES`, `MAX_MESSAGE_CHARS`, `max_tokens`,
  `MAX_TURNS_PER_HOUR` in `app/api/ai/chat/route.ts`.
