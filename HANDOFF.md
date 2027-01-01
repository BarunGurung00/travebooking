# HANDOFF — MyHimalayanTrip

State as of **2026-11-29**. Project context lives in `AI_CONTEXT.md`;
planner internals in `Plan_With_AI.md`.

---

## 1. Completed changes (this round)

**Trek listing (`/Treks`) — redesigned and finished**

| File | Change |
|---|---|
| `app/Treks/HeroSlideshow.tsx` | **new** — 5-photo crossfade (7.5s, slow zoom), pause/play + segment progress bar, `prefers-reduced-motion` respected |
| `app/Treks/page.tsx` | hero wired in, `bestSeasons` added to the query, LCP image preloaded |
| `app/components/SiteHeader.tsx` | logo swapped to `/images/brand/logo.png`; `Plan with AI` pill is borderless with a hue-rotating sparkle; `/Treks` header is `absolute` (scrolls away) and transparent over the hero; nav collapses to a hamburger sheet below `lg` |
| `app/Treks/TreksGrid.tsx` | collection chips (All / Short hikes / Teahouse treks / High passes / Best in spring / Under 4,000 m) with counts and `?set=` URL sync, chips between heading and sort, scroll arrows on overflow, chips row collapsed until the page scrolls, heading renamed "Treks & hikes" |
| `app/components/treks/TrekCard.tsx` | borderless card, `16:10` photo (`rounded-t-xl rounded-b-md`), hover = soft shadow + 1.03 zoom only, region + difficulty dot + duration + altitude rows, no rating |
| `app/components/treks/TrekFilterBar.tsx` | premium pill selects (icon + chevron), embedded mode, live search first, `aria-label`s, mobile sheet |
| `app/components/treks/constants.ts` | dead price sorts removed |
| `app/globals.css` | `ai-glow-dark`, `ai-sparkle-rainbow` |
| `public/images/hero/` | 5 hero photos, 2000px WebP, 1.4 MB total (was 7.8 MB) |
| `public/images/brand/` | `logo.png` (512²), `logo-mark.svg`, `logo-full.svg` |
| `AI_CONTEXT.md` | refreshed: directory, components, feature status, **§14a Design language** (brand sky-500), gaps |
| `AI_context2.md` | deleted (merged into `AI_CONTEXT.md`) |

Earlier in the same effort: itinerary/planner work (prompt rewrite + reference data,
DB-backed chats, JSON hardening, stop/day photos, timeline editor) — see
`Plan_With_AI.md`.

---

## 2. Current goal and status

**Goal now:** treks section — listing is done, **individual trek detail page is next**.

**Works**
- `/Treks`: hero slideshow, transparent scroll-away header, hero + search row fill the
  first screen, chips + filters + sort sticky, cards 2-up mobile / 3-up desktop.
- Filtering/search/sort all functional; region search matches region names.
- `/PlanWithAI`, chat, editor, saved plans, view — unchanged and working.
- `tsc --noEmit` clean; production build passed earlier (before the listing redesign).

**Does not work / known wrong**
- Trek detail page (`app/components/poi/TrekDetail.tsx`) still has:
  - **hardcoded costs** — every trek shows `$1,200–$1,500 / $1,500–$2,200`;
  - **hardcoded FAQs** (Namche temperatures on every trek) and static packing/safety lists;
  - **"Plan this trek — coming soon"** card with a **disabled** button;
  - "coming soon" placeholders for Overview / Route summary when DB fields are empty.
- `/Destinations`, `/Transport`, `/Hotels`, `/Bookings`, `/Trips` are placeholder pages.
- Season / max-altitude filters are not wired (data exists).
- Listing not yet rebuilt for production after the redesign.

---

## 3. Architectural rules (agreed, do not break)

1. **One itinerary shape** — `ItineraryDay` / `Block` from `app/data/ebc-itinerary.ts`
   is used by chat, editor, view and covers. Never introduce a second shape.
2. **Data over prompt** — numbers (permit fees, transport times) come from the
   `Permit` table via `lib/contextPack.ts`; the prompt must not hardcode volatile facts.
3. **`TrekDetail.itinerary` is shared demo data** — user edits never mutate it;
   "Personalize" opens an unsaved copy (`/Profile/plans/new/edit?trek=<poiId>`).
4. **DB is truth for chats** — persist before the model call, reconcile against
   `updatedAt`, localStorage is only a cache.
5. **Images fall back in order** — stored photo → Mapbox static thumbnail → dashed
   placeholder. Never the old cartoon default. Local assets preferred over hotlinks.
6. **Catch-all stays single** — `app/[slug]/page.tsx` handles destinations, POIs and
   `Trek_Review-g…-d…-…` URLs. Do not add a second catch-all.
7. **Brand colour** — sky-500 `#0EA5E9` is the single accent; structural borders stay
   neutral; crimson only for save/danger. Full theme pass is deferred.
8. **Server-first** — data fetching in server components; client components only for
   interaction.

---

## 4. Exact next step

Open **`app/components/poi/TrekDetail.tsx`** and fix the trustworthy-content problems,
in this order:

1. Replace the disabled **"Plan this trek — coming soon"** card (~line 240–255) with a
   working CTA calling the existing `personalize()` (or linking to
   `/Profile/plans/new/edit?trek=<poiId>`), labelled **"Plan this trek with AI"**.
2. Delete the hardcoded cost tiers (~line 333) — either derive from
   `durationDays` + required permits, or remove the block until real pricing exists.
3. Replace the hardcoded `faqs` array (~line 66) and the static packing/safety lists
   with trek-specific copy driven by `difficulty`, `maxAltitudeM` and `durationDays`.

Verify with `npx tsc --noEmit` and a manual check of
`/Trek_Review-g<geoId>-d<poiId>-<slug>` for three treks of different lengths.
