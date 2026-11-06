# MyHimalayanTrip — AI Context

> **Single source of truth** for any AI assistant working on this project.
> Read this entire file before writing code. Update it after any major change.
> **No secrets belong in this file** — reference environment variables by name only.

**Last updated:** 2026-11-05

---

## 1. What This Project Is

| | |
|---|---|
| **Name** | MyHimalayanTrip |
| **Type** | Nepal travel & treks directory + planner (TripAdvisor-style) |
| **Stage** | Deployed to production |
| **Owner** | Barun (solo developer) |
| **Production** | https://myhimalayantrip.com (Vercel + Aiven MySQL) |
| **Local URL** | http://localhost:3000 |

One-sentence summary: a content directory for Nepal — geos (places), POIs (treks/hotels/restaurants/transport/guides/permits/places), a 4-level permits system, reviews, wishlists, and auth. The long-term vision is a full OTA (bookings, payments, vendor accounts) and an AI trip planner, but those are **not built yet**.

---

## 2. Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js App Router (Turbopack) | 16.3.8 |
| Language | TypeScript | 5.x (strict) |
| Styling | Tailwind CSS | v4 |
| Icons | lucide-react | 1.x |
| Auth | Auth.js (NextAuth v5) | 5.0.0-beta.32 |
| ORM | Prisma | 6.19.3 (⚠️ do NOT upgrade to v8) |
| DB (dev) | MySQL | 9.x (local) |
| DB (prod) | Aiven MySQL | 8.4 |
| Password hashing | bcryptjs | 3.x |
| Maps | mapbox-gl + react-map-gl | 3.32 / 7.1 |
| CMS | Directus (Docker, local only) | port 8055 |

> **Critical:** Prisma is pinned to **6.19.3**. v8 renamed `prisma migrate` → `prisma migration` and breaks this project. Do not upgrade.

---

## 3. Commands

```bash
npm run dev          # localhost:3000 (Turbopack)
npm run build        # production build
npm run start        # serve production build
npm run lint         # eslint

# Prisma
npx prisma generate                 # regenerate client (runs on postinstall)
npx prisma db seed                  # run prisma/seed.ts (idempotent)
npx prisma migrate deploy           # apply migrations (prod only, confirm first)
npx prisma db execute --schema prisma/schema.prisma --file <file>.sql

# Directus (local CMS)
cd directus-local && docker compose up -d     # http://localhost:8055
```

⚠️ **Do NOT run `prisma db push`** against a DB that has Directus tables — it drops tables Prisma doesn't manage. Use `prisma db execute` for one-off SQL.

---

## 4. Environment Variables (`.env`, names only)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | MySQL connection string (Prisma). Passwords containing `@` must be URL-encoded as `%40`. |
| `AUTH_SECRET` | Auth.js secret |
| `AUTH_URL` | Base URL (local vs prod) |
| `AUTH_TRUST_HOST` | `true` (required for Auth.js v5 behind proxy) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth credentials |
| `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` | Mapbox token (client-exposed) |

`.env` is git-ignored (see `.gitignore`). Production values live in the Vercel dashboard. **Never paste actual values here or into chat.**

---

## 5. Directory Structure

```
my-ota/
├── auth.ts                    # Auth.js (NextAuth v5) config
├── prisma/
│   ├── schema.prisma          # 10 models (see §6)
│   ├── seed.ts                # orchestrator — imports all seeds in order
│   ├── migrations/            # 1 migration (20261019103826_init)
│   └── seeds/
│       ├── geo/nepal.ts       # 32 geos (country → provinces → districts → cities)
│       ├── poi/core.ts        # base POIs (hotels, restaurants, transport, guides, permits, places)
│       ├── poi/treks.ts       # 20 treks (Poi + TrekDetail), poiId 100001–100020
│       └── permit/            # 7 modules: categories, visa-tims, national-parks,
│                              #   restricted-areas, local-municipality, climbing, special-clearances
├── lib/
│   ├── prisma.ts              # PrismaClient singleton (import from "@/lib/prisma")
│   ├── geo.ts                 # buildBreadcrumb, sectionUrl, poiUrl, poiCategoryKey
│   ├── permit.ts              # buildPermitBreadcrumb, get*Url helpers
│   └── sections.ts            # SECTIONS array (Tourism/Hotels/Treks/Transports/Guides/Permits)
├── types/next-auth.d.ts       # module augmentation (session.user.id, role)
├── public/
│   ├── permits/               # permit images
│   ├── treks/                 # trek images {slug}-1.webp, {slug}-2.webp ...
│   └── images/
├── directus-local/            # Docker compose for Directus CMS (local only)
└── app/                       # App Router — see §7 for routing
    ├── layout.tsx             # SessionProvider + WishlistProvider + SiteHeader + SiteFooter
    ├── page.tsx               # homepage (tabs + SearchBox + directory grid)
    ├── globals.css            # Tailwind v4 + .ai-glow/.ai-sparkle CSS
    ├── [slug]/page.tsx        # ★ catch-all: Geo + POI pages (regex parsing)
    ├── Nepal-Permits/         # 4-level permit system (static folder)
    ├── Treks/                 # treks directory (page.tsx + TreksGrid.tsx)
    ├── api/                   # route handlers (see §10)
    ├── components/            # shared UI (see §11)
    ├── login|signup|profile|wishlist|PlanWithAI|Destinations|Transport|Hotels|Bookings|Trips/
    ├── sitemap.ts / robots.ts # SEO
    └── error.tsx / loading.tsx / not-found.tsx
```

---

## 6. Data Model (Prisma — 10 models)

| Model | Key fields | Notes |
|---|---|---|
| `User` | id (cuid), email (unique), passwordHash, role, image | role default `"traveler"` |
| `Account` | userId, provider, providerAccountId | `@@unique([provider, providerAccountId])` |
| `Session` | sessionToken (unique), userId, expires | JWT strategy used, so mostly unused at runtime |
| `VerificationToken` | id (autoincr), identifier, token | `@@unique([identifier, token])`; needs `id` PK for Aiven |
| `Geo` | geoId, parentId (self-ref), name, type, slug, lat, lng | `@@unique([parentId, slug])` |
| `Poi` | poiId, geoId, category, name, slug, description, price, rating, meta (Json) | `@@unique([geoId, slug])` |
| `Review` | reviewId, userId, poiId, rating (1–5), text | `@@unique([userId, poiId])` — one review per user per POI |
| `Permit` | id, parentId (self-ref), type, name, slug, description + many Json fields | `@@unique([parentId, slug])` |
| `Wishlist` | id, userId, poiId, createdAt | `@@unique([userId, poiId])` |
| `TrekDetail` | id, poiId (unique), durationDays, difficulty, maxAltitudeM, routeSummary, itinerary, requiredPermitSlugs… | 1:1 with a `Poi` where `category === "trek"` |

### Relationships
```
User 1─N Account / Session / Review / Wishlist
Geo  1─N Geo (self, parentId)   and   Geo 1─N Poi (geoId)
Poi  1─N Review / Wishlist      and   Poi 1─1 TrekDetail (optional)
Permit 1─N Permit (self, parentId)   # category → subcategory → permit
```

### Category → JSON meta shapes (important)
- `Poi.meta` for treks: `{ durationDays, difficulty, maxAltitudeM, bestSeason }`
- `Permit` uses Json columns: `aliases`, `quickSummary`, `costDetails`, `whereToGet`, `documents`, `relatedSlugs`, `whoNeeds`, `whoDoesnt`, `checkedAt`, `faqs`. These are read as arrays/objects in the UI; permit search matches `aliases` via `JSON_EXTRACT`.

---

## 7. Routing & URL Scheme (★ most important)

### Two URL formats are handled by ONE catch-all route: `app/[slug]/page.tsx`

| Kind | Pattern | Example |
|---|---|---|
| **Geo section** | `/{Section}-g{geoId}-{slug}` | `/Hotels-g977405-pokhara` |
| **POI detail** | `/{Category}_Review-g{geoId}-d{poiId}-{slug}` | `/Trek_Review-g977103-d100001-everest-base-camp-trek` |

Regexes used in `app/[slug]/page.tsx`:
```ts
POI: /^([A-Za-z]+)_Review-g(\d+)-d(\d+)-(.+)$/
GEO: /^([A-Za-z]+)-g(\d+)-(.+)$/
```

**Section keys** (`lib/sections.ts`): `Tourism` (overview), `Hotels`, `Treks`, `Transports`, `Guides`, `Permits`.
**Category titles** (capitalized first letter): `Trek`, `Hotel`, `Restaurant`, `Transport`, `Guide`, `Permit`, `Place`.

### Permit pages use a separate 4-level nested structure
```
/Nepal-Permits
/Nepal-Permits/[category]
/Nepal-Permits/[category]/[subcategory]
/Nepal-Permits/[category]/[subcategory]/[slug]
```
These live under `app/Nepal-Permits/` (a static folder), so the `[slug]` catch-all does **not** intercept them.

### Routing rules (do not break)
- Geo + POI = one catch-all at `app/[slug]/page.tsx`. **Never** create sibling `[geo]` and `[poi]` folders — Next.js forbids two dynamic folders with different names at the same level.
- Permits = nested dynamic folders under `app/Nepal-Permits/`. `[category]` and `[subcategory]` must be nested, not siblings.
- A route name can't mix literal text with brackets at the same level.
- `[slug]/page.tsx` handles two cases: if the slug matches the POI regex → render POI page; else if it matches the GEO regex → render geo section page; else `notFound()`.

---

## 8. ID Schemes (locked in — do not change)

### Geo (government-backed)
- `977` = Nepal (country)
- `9771`–`9777` = provinces
- `977` + district code = district (e.g. `977306` = Kathmandu, `977103` = Solukhumbu)
- `977` + district + `XX` = city
- No "place" level in Geo — places are POIs with `category = "place"`.

### POI (category blocks)
| Range | Category |
|---|---|
| 100000–199999 | trek |
| 200000–299999 | hotel |
| 300000–399999 | restaurant |
| 400000–499999 | transport |
| 500000–599999 | guide |
| 600000–699999 | permit |
| 700000–799999 | place |

### Permit (self-referencing tree)
- Auto-increment `id`, nullable `parentId`.
- `type` ∈ `category` (4 roots: entry, trekking, climbing, special) → `subcategory` → `permit`.
- Hierarchy enforced in code, not the DB.

---

## 9. Auth (Auth.js v5)

- **Prisma adapter + JWT sessions** (not DB sessions).
- **Providers:** Google OAuth + Credentials (email/password, bcrypt).
- Google uses `allowDangerousEmailAccountLinking: true`, scope `openid email profile`, `prompt: consent`.
- Callbacks in `auth.ts`:
  - `signIn` → saves Google profile picture to `user.image`.
  - `jwt` → fetches fresh `role` + `image` from DB, stores in token.
  - `session` → injects `session.user.id`, `role`, `image`.
- `types/next-auth.d.ts` augments the session type. Avoid `as any` on `session.user`.
- Auth-check pattern for write endpoints: `const session = await auth(); if (!session?.user?.id) return 401`.

---

## 10. API Routes (`app/api/`)

| Route | Method | Purpose |
|---|---|---|
| `/api/auth/[...nextauth]` | — | Auth.js handler |
| `/api/signup` | POST | Create user (bcrypt, email normalized) |
| `/api/search` | GET `?q=` | Search geos + POIs (min 2 chars) → `{ results }` |
| `/api/reviews` | GET `?poiId=` / POST | List reviews / create review **and recompute `Poi.rating`** from aggregate |
| `/api/profile` | PATCH | Update name/email (auth-checked) |
| `/api/permits/search` | GET `?q=` | Raw SQL permit search (matches name/aliases/description) |
| `/api/wishlist` | GET / POST | List saved POIs / upsert a save (idempotent) |
| `/api/wishlist/ids` | GET | Just saved `poiId`s for current user |
| `/api/wishlist/[poiId]` | DELETE | Remove from wishlist |

**Response convention:** errors → `{ error }` with 4xx/5xx status; success → `{ resource }` / `{ results: [] }` / `{ items }` with 200/201. Auth-check all write endpoints.

---

## 11. Key Components (`app/components/`)

- **Shell:** `SiteHeader` (fixed, h-16, z-50), `SiteFooter`, `AuthButtons`, `Breadcrumb`, `SectionTabs`, `SearchBox` (debounced, AbortController), `EmptySection`, `PlaceholderPage`, `PoiCatalog`.
- **POI:** `poi/PoiCard`, `poi/PoiHero`, `poi/PoiInfo`, `poi/TrekDetail`, `poi/TrekPhotoGallery` (probes `{slug}-1..6.webp`, arrows + counter).
- **Treks:** `treks/TrekCard`, `treks/TrekFilterBar` (region/duration/difficulty/search), `treks/constants.ts`.
- **Permits:** ~20 files under `permits/` (cards, search, matrix, detail, FAQs, lightbox, decision guide).
- **Review:** `review/ReviewForm`, `review/ReviewList`.
- **Profile:** `profile/ProfileForm`.
- **Wishlist:** `wishlist/WishlistProvider` (context, saved IDs set), `WishlistButton`, `WishlistCard`.
- **Widget:** `TravelpayoutsWidget` (third-party monetization embed).

---

## 12. Coding Conventions

### Client vs Server components
- **Server by default** — only add `"use client"` when using hooks (`useState`, `useEffect`, `useSession`), event handlers, or `useRouter`.
- Server components use `auth()`; client components use `useSession()`.

### Next.js 16 specifics (breaking changes)
- `params` and `searchParams` are **Promises** — always `await` them.
- `cookies()`, `headers()`, `draftMode()` are async too.

### Prisma
- Always import from `@/lib/prisma` (singleton).
- Prefer `select` over returning full rows.
- Use `upsert` for idempotent seeds.
- Use `Prisma.JsonNull` / `Prisma.DbNull` when writing JSON nulls.
- The seed's TrekDetail insert needs `timeout: 30000` for Aiven.

### Styling (Tailwind v4)
- Primary accent = `sky-600`; neutral = slate.
- Cards `rounded-3xl`, inputs `rounded-xl`.
- Headings `font-black`/`font-extrabold`, buttons `font-bold`.
- Anchor targets get `scroll-mt-32` (clears the fixed header).

### Forms
- `useState` for fields + loading + error; `router.refresh()` on success; `router.push(callbackUrl || "/")` for navigation.

---

## 13. Critical Rules

### Do NOT
- Upgrade Prisma to v8.
- Run `prisma db push` against a DB with Directus tables (drops them). Use `db execute`.
- Create sibling `[geo]`/`[poi]` folders, or sibling `[category]`/`[subcategory]` folders.
- Change the geo/POI/permit ID schemes or seed IDs (URLs depend on them).
- Run `prisma migrate reset` / `db push --force-reset` against Aiven (wipes data).
- Put logout in the header (it lives in the dropdown).
- Use `<img>` in production (migrate to `next/image`; not done yet).
- Put images under `app/` — they must go in `public/`.
- Remove `"postinstall": "prisma generate"` from `package.json` (Vercel build depends on it).
- Paste secrets into chat or commit `.env`.

### DO
- `await params` / `await searchParams` everywhere.
- Use category-specific POI URLs (`/{Category}_Review-...`).
- Recompute `Poi.rating` after review create/delete.
- Auth-check every write endpoint.
- Add reverse relations on both sides of every Prisma relation.
- Keep `AI_CONTEXT.md` updated after major changes.

---

## 14. Feature Status

**✅ Built & deployed**
- Geo + POI directory (32 geos, 30+ base POIs, 20 treks)
- Treks directory (`/Treks`) + rich trek detail pages with photo gallery
- Auth (email/password + Google, profile pictures, dropdown)
- Reviews (one per user per POI, rating recompute)
- Permits (4-level tree, 4 categories → 11 subcategories → permits, search)
- Wishlist (provider context, heart button, `/wishlist` page, optimistic updates)
- SEO (`sitemap.ts`, `robots.ts`)
- Directus CMS (local only)

**🚧 Placeholder / not built**
- `/Destinations`, `/Transport`, `/Hotels` — static placeholders
- `/PlanWithAI` — placeholder ("coming soon")
- `/Bookings`, `/Trips` — placeholder pages
- Trek content gaps (route summaries, itineraries, best seasons for some treks)
- Real bookings / payments / vendor accounts (the actual "OTA" layer)

---

## 15. Current Work in Progress (uncommitted, as of 2026-11-05)

| File | State |
|---|---|
| `app/components/poi/TrekDetail.tsx` | modified (unstaged) |
| `app/components/poi/TrekPhotoGallery.tsx` | modified (unstaged) |
| `app/sitemap.ts`, `app/robots.ts` | new (untracked) |

Active focus: trek detail / photo-gallery refinement + SEO (sitemap/robots).

---

## 16. Roadmap (next steps)

1. Fill trek content (route summaries, itineraries, best seasons).
2. Build `/Destinations` directory (provinces → districts → cities).
3. Build real "Plan with AI" (LLM integration).
4. Build bookings / trips (the OTA layer).
5. Migrate `<img>` → `next/image` for image optimization.

---

## 17. Security Notes

- `.env` is git-ignored and untracked — keep it that way.
- Do **not** store real credentials in this file or any tracked `.md`.
- A stray Aiven token fragment was found on its own line in the local `.env`; delete it and rotate if it was a real credential.
- Rotate any credentials that may have been exposed in earlier handoff docs or shared chat links.
