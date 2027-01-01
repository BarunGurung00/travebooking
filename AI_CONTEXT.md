# AI_CONTEXT.md — MyHimalayanTrip

The single source of truth for anyone (human or AI) working on this repo.
Read it fully before writing code; update it after any major decision.

**Last updated:** 2026-12-17

> Deep detail on the AI planner lives in [`Plan_With_AI.md`](Plan_With_AI.md).
> This file is the map of the whole project; that file is the zoom on one room.

---

## 0. How to use this file

New session / new engineer:

1. Read this file end to end (~10 minutes).
2. Read `Plan_With_AI.md` if the task touches the planner, itineraries or maps.
3. Skim `prisma/schema.prisma` — the data model is the contract.
4. Before coding: `npm run dev`, `npx tsc --noEmit`.
5. Reply with a short summary of what you understood before changing anything.

When you finish a significant change, update the affected section here — stale
docs are worse than none.

---

## 1. What this project is

A Nepal travel site (TripAdvisor-shaped) — directory + SEO surface + trip
planning:

| Surface | What it does |
|---|---|
| **Geo/POI directory** | 32 destination pages and 30+ POIs via one catch-all route |
| **Treks** | 20 trek families with detail pages and photo galleries |
| **Permits** | 4-level tree (category → subcategory → permit) with 56 permits (54 curated + 2 preview samples) |
| **Plan with AI** | Interview-style planner that generates Nepal itineraries, saves and edits them |
| **Saved plans** | My Plans list, read-only view, full itinerary editor, drafts |
| **Auth** | Email/password + Google, profile, wishlist, reviews |
| **SEO** | sitemap + robots generated from the DB |

Stack: **Next.js 16 App Router · React 19 · Prisma 6 · MySQL · Tailwind v4 ·
Auth.js v5 · Mapbox GL · DeepSeek (OpenAI SDK)**.

---

## 2. Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js **16.3.8** (App Router, Turbopack) | server components by default |
| UI | React **19.2.8** | no `useEffect` for data that the server can fetch |
| Styling | Tailwind **v4** (`@import "tailwindcss"`) | no `tailwind.config` — tokens in `globals.css` |
| DB | **MySQL** (Prisma **6.19.3**) | local in dev, **Aiven** in production |
| ORM | Prisma, migrations in `prisma/migrations/` | baseline + 3 follow-ups |
| Auth | **Auth.js v5** (`next-auth@5 beta`) | JWT sessions, Google + Credentials |
| Maps | **mapbox-gl 3.x** + `react-map-gl` | token is referer-restricted |
| AI | **DeepSeek** via `openai` SDK | model `deepseek-flash` |
| Icons | `lucide-react` | |
| CMS | Directus (local only, optional) | not used by production pages |

---

## 3. Commands

```bash
# dev
npm run dev                  # http://localhost:3000
npx tsc --noEmit             # type gate — run before every commit
npm run build                # production build (see caveat below)

# database
npx prisma generate          # after schema changes (also runs on postinstall)
npx prisma migrate dev       # create a migration in dev
npx prisma migrate deploy    # apply migrations (production / Aiven)
npx prisma migrate status    # verify history is clean
npx prisma studio            # browse data
```

**Build caveat:** building in place overwrites `.next` while the dev server is
running. Build in a temp copy (rsync + hardlinked `node_modules`) if the dev
server must stay up.

**Trek demo itineraries** (writes `TrekDetail.itinerary`, calls DeepSeek):

```bash
node --env-file=.env scripts/generate-trek-itineraries.mjs --write --ids <poiId>
# flags: --all --force --lean --concurrency N
```

---

## 4. Environment variables (names only)

```
DATABASE_URL                    # MySQL — local dev, Aiven in production (needs TLS)
AUTH_SECRET
AUTH_URL                        # must match the deployed origin
AUTH_TRUST_HOST
AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN # referer-restricted: works on pages, not server-side
DEEPSEEK_API_KEY
SEED_TOKEN                      # guards seed-only endpoints
```

Never commit values. `.env` is local; production values live in the host
(Vercel) dashboard.

---

## 5. Directory structure

```
app/
  page.tsx                      home
  [slug]/page.tsx               ONE catch-all for destinations and POIs
  Treks/                        listing: page.tsx (server), HeroSlideshow.tsx,
                                TreksGrid.tsx (filters + chips + cards)
  Destinations/page.tsx         destination directory
  Nepal-Permits/                4-level permit tree + search
  PlanWithAI/                   planner + chat (see Plan_With_AI.md)
  Profile/                      profile, plans list, view, editor
  Wishlist/  Bookings/  Trips/  Flights/  Stays/  Hotels/  Transport/
  login/  signup/               auth pages
  api/                          route handlers (see §10)
  components/                   ui, poi, permits, itinerary, plans, ai, treks, ...
  data/                         canonical types + sample trips (ebc-itinerary.ts, sample-plans.ts)
lib/                            prisma, auth, itinerary, covers, images, search, context pack
prisma/
  schema.prisma                 12 models
  migrations/                   baseline_full_schema → add_plan_status → add_chats → chat_itinerary
  seeds/                        geo, poi, permits, treks (modular)
scripts/
  generate-trek-itineraries.mjs AI itineraries for trek detail pages
public/
  treks/                        trek photography (webp)
  images/                       covers, pois/ (downloaded POI photos),
                                hero/ (hero-1..5.webp for /Treks),
                                brand/ (logo.png + SVG lockups)
```

---

## 6. Data model (Prisma — 20 models)

```
User ─┬─ Account, Session, VerificationToken        (Auth.js)
      ├─ Review        (1 per user per Poi, drives avg rating)
      ├─ Wishlist      (1 per user per Poi)
      ├─ SavedPermit   (1 per user per Permit — bookmark)
      ├─ PermitFeedback (community corrections, optional user)
      ├─ SavedPlan     (itineraries the user owns)
      └─ Chat          (AI conversations)

Geo      hierarchical: country → province → district → city → area
Poi      belongs to a Geo; category + JSON meta; optional TrekDetail
Permit   self-referencing tree (category → subcategory → permit), JSON costDetails,
         imageSrc/imageAlt/imageCaption/imageCredit; rule fields minGroup,
         guideRequired, groupNote, childPolicy, nrnPolicy, extensionRule,
         approvalChain, overlapNotes, relatedTrekSlugs, locationMode, vatNote,
         durationType, baseDurationDays, maxDurationDays, reentryRule, paymentMethod,
         advanceNoticeDays, advanceNationalities, advanceApplicationNote, guideRatio,
         garbageDeposit; rates/images/locations/feedback relations
PermitRate  structured fee rows: nationality, season, days, amount/extraDayAmount,
         currency, unit, vatNote, note
PermitImage  multiple photos: kind document|landmark, src, alt, caption, credit, order
PermitLocation  office/counter cards: name, role, arrangedBy, image, mapsUrl, hours, payment, note
PermitFeedback  community correction: type, note, status, optional userId
SavedPermit  user bookmark: (userId, permitId) unique; API resolves the UI's slug key
TrekDetail  demo itinerary + cover for a trek POI (shared, never mutated by users)
            + region slug (grouping in Permits by trek; labels in lib/regions.ts;
              seeded from TREK_REGION_BY_POI) + permitVariants JSON
SavedPlan   user itinerary: status draft|saved, coverImage, sourceTrekPoiId, sourceChatId
Chat        messages JSON, context JSON, itinerary JSON, planId
```

Key JSON shapes:

- `SavedPlan.itinerary` / `Chat.itinerary` / `TrekDetail.itinerary` → `ItineraryDay[]`
- `Permit.costDetails` → `[{ label, value }]`, `Permit.checkpoints` → grid
- `Permit.rates` → `PermitRate[]` structured fees by nationality/season/duration;
  `TrekDetail.permitVariants` → `[{ label, permitSlugs }]`
- `Permit.approvalChain` → `{ steps: string[]; leadTimeDays: string }`;
  `Permit.overlapNotes` → `{ replaces?, combineWith?, warnings? }`
- `Poi.meta` → category-specific fields

The canonical `ItineraryDay` / `Block` types live in `app/data/ebc-itinerary.ts`
and are documented in `Plan_With_AI.md` §3.

---

## 7. Routing and URL schemes

**One catch-all does destinations and POIs:**

```
/                  home
/[slug]            destination OR poi, decided in the page (entity lookup)
/Treks             directory
/Nepal-Permits/... 4 nested levels: [category]/[subcategory]/[slug]
/PlanWithAI        planner
/PlanWithAI/chat/[id]
/Profile/plans     list · [id] view · [id]/edit · new/edit?trek=|sample=
```

Rules: never add a second catch-all; new top-level marketing routes go above it.
Reserved first segments (Treks, Permits, Profile, …) must not collide with a
destination slug.

---

## 8. ID schemes (locked — do not change)

| Entity | Scheme | Example |
|---|---|---|
| Geo | government codes, hierarchical | `NP-BAG-STH-KTM` |
| POI | category blocks + sequence | `TRK-001` |
| Permit | self-referencing tree, slugged | `tims-registration` |

These appear in URLs and seeds; changing one breaks links and SEO.

---

## 9. Auth (Auth.js v5)

- `auth()` in server components and route handlers; `authConfig` in `lib/auth.ts`.
- JWT strategy, Prisma adapter for accounts; Google + Credentials (bcrypt).
- Every user-owned table is filtered by `userId` — never trust an id from the URL.
- `/Profile/*` and plan APIs require a session; anonymous users can browse and plan
  only up to the point of saving.

---

## 10. API routes

| Route | Methods | Purpose |
|---|---|---|
| `/api/ai/chat` | POST | one planner turn (DeepSeek + normalise + persist) |
| `/api/chats` | GET, POST | list / upsert a conversation |
| `/api/chats/[id]` | GET, DELETE | load / delete a conversation (never its plan) |
| `/api/plans` | GET, POST | list recents / create a plan (optional `trekPoiId`) |
| `/api/plans/[id]` | PUT, DELETE | update (status, cover) / delete |
| `/api/plans/save` | POST | save an AI plan (idempotent by `sourceChatId`) |
| `/api/plans/from-trek` | POST | clone a trek demo (superseded by `POST /api/plans`) |
| `/api/search` | GET | global search |
| `/api/permits/search` | GET | permit search |
| `/api/permits/saved` | GET, POST, DELETE | list / bookmark one-or-many (merge local cache) / clear |
| `/api/permits/saved/[slug]` | DELETE | remove one bookmarked permit (owner-scoped) |
| `/api/reviews` | POST/GET | create / list reviews |
| `/api/wishlist`, `/api/wishlist/[poiId]`, `/api/wishlist/ids` | — | wishlist CRUD |
| `/api/profile` | — | profile update |
| `/api/signup` | POST | credentials signup |
| `/api/auth/[...nextauth]` | — | Auth.js handler |

Conventions: validate the body, return typed JSON errors, never leak Prisma
messages, and gate writes on `auth()`.

---

## 11. Key components

```
components/poi/        TrekDetail (demo itinerary + Personalize), gallery, cards
components/permits/    tree, detail, checkpoints, FAQs, lightbox, search,
                       SavedPermitsPanel + PermitBookmarkProvider (account sync)
components/saved/      SavedTabs — Treks & Places | Permits tabs for /Saved
components/itinerary/  editor primitives: day/block modals, reorder, menus
components/plans/      PlanCard, PlanCover, DayThumb, CoverPicker, PhotoEditor,
                       SavedPlanView, dayMarkers (map pins/popups), ConfirmDelete
components/ai/         ChatsDrawer
components/            SiteHeader, AuthButtons, shared ui
```

Map conventions: `dayMarkers.ts` builds numbered day pins, grouped pins (`1·12`),
stop dots, and DOM-based popups (never `innerHTML` with user data).

Trek listing pieces:

```
app/Treks/page.tsx                     server query + hero
app/Treks/HeroSlideshow.tsx            5-photo slideshow, pause + segments
app/Treks/TreksGrid.tsx                filters, collection chips, sort, grid
app/components/treks/TrekCard.tsx      the card
app/components/treks/TrekFilterBar.tsx search + pill selects (has `embedded`)
app/components/treks/constants.ts      difficulty, duration buckets, sort options
```

---

## 12. Conventions

**Client vs server.** Data fetching happens in server components; client
components are for interaction only. Never `useEffect` what the server can fetch.

**Next.js 16 specifics.** `params` / `searchParams` are Promises — `await` them.
Route handlers export `GET/POST/PUT/DELETE`. `metadata` is async where dynamic.

**Prisma.** One client instance from `lib/prisma.ts`. Use `select` to avoid
over-fetching. Wrap multi-step writes in `$transaction`. After schema edits run
`prisma generate` (stale client causes "property does not exist").

**Styling.** Tailwind v4 utilities, mobile-first. Slate for text, sky for accents,
rounded-xl/2xl cards, `line-clamp` for long text. No inline styles except for
dynamic map/marker colours.

**Forms.** Controlled inputs, disable the submit while pending, show inline
errors, never navigate away before the response.

**Dates.** Store `dateISO` (`YYYY-MM-DD`); format for display with
`formatDayDate()`. Never store "Nov 20".

---

## 13. Critical rules

**Do not**
- change `DATABASE_URL` to production or run `migrate reset` without an explicit ask
- mutate `TrekDetail.itinerary` from user actions (it is the shared demo)
- delete a `Chat` and its `SavedPlan` together (they are independent)
- hardcode prices/fees in prompts — they come from the `Permit` table
- add a second catch-all route
- commit `.env` or any secret
- trust `userId` from the client

**Do**
- verify with `npx tsc --noEmit` before claiming success
- keep `ItineraryDay`/`Block` as the single itinerary shape everywhere
- run new pages through mobile widths first
- update this file when architecture changes

---

## 14. Feature status

**Built and deployed**
- Geo + POI directory (32 geos, 30+ POIs, 20 treks) with photo galleries
- Permits: 4-level tree, 56 permits, search, checkpoints, FAQs components
- **Saved permits (2026-12-14)**: `SavedPermit` DB model + sync API, anonymous
  localStorage bookmarks merged into the account on login, `/Saved` hub with
  Treks & Places | Permits tabs, bookmark button on permit detail, Saved links in
  header/auth menu, saved-count card in Profile
- **Permits hub extras (2026-12-14)**: SAARC info popover beside Nationality,
  "Permits by trek" grouped by `TrekDetail.region` with comma-separated permits and
  an 8-per-region "Show all" collapse, horizontal photo-first permit directory cards
  (bookmark heart + link to permit page)
- **Permits category/subcategory templates (2026-12-15)**: wide open layout
  (`max-w-7xl`, no boxed hero): category/subcategory name → lead → Overview writing
  space (`longDescription` + ReadMore; "Yet to be added" while empty), optional At a
  glance (`quickSummary`) and "Good to know" (`notes`) blocks, subcategory comparison
  (desktop table / mobile rows, Cost · Validity · Arranged by, filter over 5, show-all
  over 8), photo cards where `imageSrc` exists, nationality key, labelled
  Previous/Next pagination, shared `lib/permitPages.ts` cached queries +
  `lib/permitDisplay.ts` helpers, category/subcategory `generateMetadata`, category
  counts line + subcategory permit count in the table header (`Permit - N`),
  subcategory cards showing up to 2 example permit names, tightened section spacing.
  At a glance comes before Overview; banner/photo cards sit after the data blocks.
- **Permit locations (2026-12-17)**: `Permit.checkpoints` JSON (migration copies legacy
  `checkedAt`); detail page and subcategory “Where it's checked” block read it, hidden
  until seeded.
- **Permit detail structure (2026-12-22)**: wide `max-w-7xl` open section layout;
  `PermitImage` gallery (multiple document samples + landmark, lightbox when >1),
  `PermitLocation` cards, approval/overlap/extension modules, feedback API
  (`PermitFeedback`), event-style metadata + BreadcrumbList/WebPage JSON-LD.
  Existing `imageSrc` rows were backfilled as document images. Curated trek links
  can also be stored in `Permit.relatedTrekSlugs`; reverse `requiredPermitSlugs`
  links still merge in. Six preview permits are seeded via
  `npm run seed:permit-samples` (existing canonical slugs preserved for the four
  existing records).
- **Permit detail UX (2026-12-23)**: 3-column nationality price strip + bordered
  2-column validity/VAT/children/group grid; seasonal matrix in the cost section;
  location `locationMode` subtitles and per-card `role` badges; "Along the route"
  moved below the main info; empty Overview hidden; document gallery uses a
  2/3/4-column grid when multiple photos exist; Along the route uses a horizontal
  snap strip (single image full-width, multiple images peek the next on mobile with
  arrow controls); notes deduplicated against overlaps/warnings. Payment method sits under the price strip; optional
  duration/re-entry/advance-notice rows appear only when populated. Fixed-window
  permits with multiple foreign duration rates render a Duration/Foreign fee/Entry
  matrix instead of the nationality strip. Advance-application lists render as an
  amber callout; overlap links become clickable. Info-tip panels are portalled to
  body with fixed positioning so cards cannot clip them.
- **Connected permit/trek cards (2026-12-24)**: minimalist image cards
  (`ConnectedCard`) render below the untouched plain-text related-links block.
  Permit card links use `/nepal-permits/...`; `next.config.ts` rewrites lowercase
  permit URLs to the existing `/Nepal-Permits` route tree. Card images prefer
  landmark, then document, then `imageSrc`; treks use `TrekDetail.coverImage`.
- **Permit verification dates (2026-12-22)**: detail shows `Last verified` when
  `Permit.lastVerified` is set, otherwise `Last updated` from `updatedAt`; the
  subcategory badge uses the subcategory's `lastVerified` or the latest permit's; the
  hub hero pill uses the latest across the permit tree. All hidden when null.
- **Permit rules & rates (2026-12-17)**: `PermitRate` table (nationality, season, days,
  amount/currency, unit, vatNote, note), `Permit.minGroup/guideRequired/childPolicy/nrnPolicy`,
  `TrekDetail.permitVariants`; subcategory comparison prefers structured rates over
  free-text costDetails and has an optional Rules & exceptions block.
- **Permit image slots (2026-12-15)**: `imageSrc` drives category/subcategory banners,
  hub category-card thumbnails, photo cards and the detail photo; `imageAlt` fallback,
  `imageCaption` + `imageCredit` shown with the image (banner/detail), credits shown
  on photo cards. Seed the fields on the Permit row — no code change needed.
- Auth (email/password + Google), profile, wishlist, reviews with rating recompute
- **Plan with AI**: interview → itinerary → save; DB-backed chats; drafts; editor; view
- **Saved plans**: covers, drafts, delete, edit, canonical itinerary everywhere
- SEO: sitemap + robots from the DB
- Images: local POI photos + `/treks` photography + Mapbox thumbnails as fallback
- **Treks region filter (2026-12-14)**: region dropdown, search and card labels use the
  canonical trek regions from `lib/regions.ts` (not Geo districts);
  `?region=<slug>` (e.g. `?region=langtang`), filter matches `TrekDetail.region`.
- **Treks listing (redesigned 2026-11-28)**: full-bleed 5-photo slideshow hero with
  pause/segments, transparent header that scrolls away, search row pinned at the fold,
  collection chips (All / Short hikes / Teahouse / High passes / Best in spring /
  Under 4,000 m), pill filters, borderless cards with 2-up mobile grid

**Placeholder / not built**
- `/Destinations`, `/Transport`, `/Hotels`, `/Bookings`, `/Trips` are static
  "coming soon" pages (Transport/Hotels/Bookings/Trips are in the nav — nav
  hygiene pending)
- Trek detail page still has "coming soon" content blocks (overview, route summary)
- Real bookings / payments / vendor accounts (the actual OTA layer)
- Permits detail: some descriptions/FAQs/who-needs are content-pending

---

## 14a. Design language (current)

**Brand colour — sky-500 `#0EA5E9`.** It is in the logo, the wordmark and the trek
UI. Kept as the single brand accent; a full theme pass is planned later (tokenise
`--brand`, warm the page background, keep structural borders neutral, use crimson
only for save/danger). Do not scatter `sky-600/700` in new work — prefer the brand
token once it exists.

**Header**
- Default: white, `h-16`, hairline bottom border, fixed.
- `/PlanWithAI/chat/*`: no header (full-screen workspace).
- `/Treks`: `absolute` (scrolls away), transparent over the hero, white text,
  `Plan with AI` pill is borderless with a hue-rotating sparkle; below `lg` the nav
  collapses into a hamburger sheet.

**Trek listing**
- Hero `calc(100dvh − 64px)` on desktop, `68dvh` mobile — hero + search row fill the
  first screen exactly.
- Search row sticks with the headers; the chips row sits inside the same sticky
  block but is collapsed until the page scrolls (`max-h-0 → max-h-24`).
- Cards: `16:10` photo (`rounded-t-xl rounded-b-md`), no card background, no border
  on hover (soft shadow + `1.03` zoom only), info rows `Region: … · ● Level` and
  `Duration: … · ⛰ altitude`, difficulty as coloured dot + plain name.
- Grid: 2-up mobile, 3-up `lg`, `gap-x-6 / gap-y-9` desktop.

**Imagery**
- Local-first: `public/images/hero/*.webp` (2000px, ~200–450 KB), `public/treks/*.webp`.
- Fallback chain for any thumbnail: stored photo → Mapbox static thumbnail →
  dashed placeholder (never the bundled cartoon).

---

## 15. Known gaps / roadmap

1. **Destination photos** for covers — `public/images/{kathmandu,pokhara,chitwan,everest,annapurna}.webp`
   exist as covers; new destinations fall back to map thumbnails.
2. **Trek detail polish** — replace "coming soon" blocks, link the AI card to Personalize.
3. **Nav hygiene** — build or hide the four stub pages.
4. **Permits content** — seed descriptions/FAQs so the placeholder blocks vanish.
5. **Planner extras** — auto-draft abandoned chats, Stop button, surface 429 wait.
6. **`Poi.imageSrc`** — per-POI photos from the DB instead of Wikimedia.
7. **Image hosting** — AI-generated plans still hotlink Wikimedia (rate-limited at scale);
   download/cache to `public/images/` or a bucket.
8. **Trek listing leftovers** — Season + Max-altitude filters (data exists, not wired);
   mobile filter sheet missing Season and "Clear all"; no JSON-LD `ItemList`;
   empty state could offer the nearest collection.
9. **Trek detail page (next up)** — hardcoded costs (`$1,200–$2,200` for every trek),
   generic FAQs/packing/safety copy, "Plan this trek — coming soon" card still
   disabled, Overview/Route-summary placeholders. File: `app/components/poi/TrekDetail.tsx`.

---

## 16. Security notes

- All secrets live in the environment; `SEED_TOKEN` guards seed endpoints.
- Owner checks on every `SavedPlan` / `Chat` / `Review` / `Wishlist` write.
- Rate limit the planner (20 turns/hour/user); it is in-memory per instance today.
- Uploaded covers are size/type validated before storage.
- Map popups are built from DOM nodes — never inject user text as HTML.

---

## 17. Where the detail lives

| Topic | File |
|---|---|
| Planner, chat, itineraries, images, maps, prompt | [`Plan_With_AI.md`](Plan_With_AI.md) |
| Data model contract | `prisma/schema.prisma` |
| Canonical itinerary types | `app/data/ebc-itinerary.ts` |
| Agent rules for Next 16 | `AGENTS.md` |
