markdown
# AI_CONTEXT.md — MyHimalayanTrip Project Handoff

This file is the source of truth for any AI session working on this project.
Read it fully before writing any code. Update it when major decisions are made.

**Last updated:** 2026-11-02

---

## 0. HOW TO USE THIS FILE (READ FIRST)

If you are a new AI session:
1. Read this entire file before doing anything.
2. Reply with: "I've read AI_CONTEXT.md. Here's what I understand: [tech stack], [last 3 things built], [current state], [what's next]."
3. Wait for the user's instruction before writing code.
4. Test after every change.
5. Update this file when a major decision is made.

**Full conversation history:**
https://chat.deepseek.com/share/ryuxg4gf4hruktx387

---

## 1. PROJECT OVERVIEW

**Name:** MyHimalayanTrip
**Type:** Nepal travel & treks directory + planner (TripAdvisor-style)
**Stage:** Deployed to production. Auth, Geo/POI, Permits, and Wishlist all live. Treks section is next.

**Long-term vision:**
- Nepal-specific travel planner (Himalayas, hills, Terai — all of Nepal)
- OTA features eventually (bookings, payments, vendor accounts)
- Reviews + wishlist are the current community features
- AI-powered trip planning ("Plan with AI" — page exists as placeholder)

**Owner:** Barun (solo developer)
**Local path:** `/Users/barun/Desktop/my-ota`
**Local URL:** `http://localhost:3000`
**Production:** `https://myhimalayantrip.com` (Vercel)
**Directus CMS:** `http://localhost:8055`

---

## 2. TECH STACK

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js App Router (Turbopack) | 16.3.8 |
| Language | TypeScript | 5.9.3 |
| Styling | Tailwind CSS | v4 |
| Icons | lucide-react | latest |
| Auth | Auth.js (NextAuth v5) | beta |
| ORM | Prisma | 6.19.3 (STABLE — NOT v8 RC) |
| DB (dev) | MySQL | 9.2.0 (local) |
| DB (prod) | Aiven MySQL | 8.4.11 |
| Password | bcryptjs | latest |
| CMS | Directus (Docker) | 11.17.0 |
| Container | Docker Desktop | 29.9.2 |
| Compose | Docker Compose | v5.6.1 |
| Hosting | Vercel | — |

**CRITICAL:** Do NOT upgrade Prisma to v8 RC. Stay on 6.x. v8 renamed `prisma migrate` → `prisma migration`.

---

## 3. DIRECTORY STRUCTURE
my-ota/
├── .env
├── auth.ts ← Auth.js config
├── package.json ← has "prisma": { "seed": "tsx prisma/seed.ts" }
│ and "postinstall": "prisma generate"
│
├── prisma/
│ ├── schema.prisma ← 9 models: User, Account, Session, VerificationToken, Geo, Poi, Review, Permit, Wishlist
│ ├── seed.ts ← orchestrator (imports all 9 domain seeds)
│ ├── migrations/
│ └── seeds/
│ ├── geo/
│ │ └── nepal.ts ← 31 geos
│ ├── poi/
│ │ └── core.ts ← 30 POIs (5 treks, 5 hotels, 3 restaurants, 3 transport, 2 guides, 2 permits, 10 places)
│ └── permit/
│ ├── categories.ts ← 4 categories + 11 subcategories
│ ├── visa-tims.ts
│ ├── national-parks.ts
│ ├── restricted-areas.ts
│ ├── local-municipality.ts
│ ├── climbing.ts
│ └── special-clearances.ts
│
├── lib/
│ ├── prisma.ts ← PrismaClient singleton
│ ├── geo.ts ← buildBreadcrumb, sectionUrl, poiUrl, poiCategoryKey
│ ├── permit.ts ← buildPermitBreadcrumb
│ └── sections.ts ← SECTIONS array
│
├── types/next-auth.d.ts
│
├── directus-local/
│ ├── docker-compose.yml
│ ├── uploads/
│ └── extensions/
│
├── public/permits/ ← permit images (tims-card.png, sagarmatha-np.jpg, acap.jpg, khumbu-municipality.jpeg, rap.jpg)
│
└── app/
├── layout.tsx ← SessionProvider + WishlistProvider + SiteHeader + SiteFooter
├── page.tsx ← Homepage (hero, tabs, SearchBox, DIRECTORY grid)
├── globals.css ← includes .ai-glow and .ai-sparkle CSS
│
├── Nepal-Permits/ ← 4-level permit system
│ ├── content.ts
│ ├── page.tsx ← hub (9 sections + sticky TOC + search)
│ └── [category]/
│ ├── page.tsx
│ └── [subcategory]/
│ ├── page.tsx
│ └── [slug]/page.tsx
│
├── [slug]/page.tsx ← CATCH-ALL for geo pages + POI pages
├── profile/page.tsx
├── login/page.tsx
├── signup/page.tsx
├── wishlist/page.tsx
├── PlanWithAI/page.tsx ← placeholder "coming soon"
├── Destinations/page.tsx ← static placeholder
├── Treks/page.tsx ← static placeholder (to be rebuilt as directory)
├── Transport/page.tsx ← static placeholder
│
├── api/
│ ├── auth/[...nextauth]/route.ts
│ ├── signup/route.ts
│ ├── search/route.ts
│ ├── reviews/route.ts
│ ├── profile/route.ts
│ ├── permits/search/route.ts
│ └── wishlist/
│ ├── route.ts
│ ├── ids/route.ts
│ └── [poiId]/route.ts
│
└── components/
├── SiteHeader.tsx
├── SiteFooter.tsx
├── AuthButtons.tsx
├── SearchBox.tsx
├── Breadcrumb.tsx
├── SectionTabs.tsx
├── EmptySection.tsx
├── PlaceholderPage.tsx
├── poi/{PoiCard, PoiHero, PoiInfo}.tsx
├── review/{ReviewForm, ReviewList}.tsx
├── profile/ProfileForm.tsx
├── wishlist/{WishlistProvider, WishlistButton, WishlistCard}.tsx
└── permits/
├── PermitCategoryCard.tsx
├── PermitSubCategoryCard.tsx
├── PermitListCard.tsx
├── PermitDetail.tsx
├── PermitOverviewCard.tsx
├── PermitSearch.tsx
├── PermitMatrix.tsx
├── PermitLocationCard.tsx
├── PermitImageCard.tsx
├── PermitLightbox.tsx
├── PermitPhoto.tsx
├── PermitWhoNeeds.tsx
├── PermitCheckpoints.tsx
├── PermitFAQs.tsx
├── DecisionGuide.tsx
├── SecondaryClearancesTable.tsx
├── PermitDetailBlock.tsx
└── PermitPaper.tsx

text

---

## 4. KEY ARCHITECTURAL DECISIONS

### 4.1 URL Schemes (locked in)

**Geo pages (places):**
/Tourism-g{geoId}-{slug} ← overview
/Hotels-g{geoId}-{slug}
/Treks-g{geoId}-{slug}
/Transports-g{geoId}-{slug}
/Guides-g{geoId}-{slug}
/Permits-g{geoId}-{slug}

text

**POI pages (things):**
/<Category>_Review-g{geoId}-d{poiId}-{slug}

text

**Permit pages (4-level):**
/Nepal-Permits
/Nepal-Permits/[category]
/Nepal-Permits/[category]/[subcategory]
/Nepal-Permits/[category]/[subcategory]/[slug]

text

**CRITICAL ROUTING RULES:**
- Geo + POI: one catch-all at `app/[slug]/page.tsx` with regex parsing
- Permits: 4 nested dynamic folders under `app/Nepal-Permits/`
- DO NOT create separate `[geo]` and `[poi]` folders at same level — Next.js forbids
- DO NOT create `[category]` and `[subcategory]` as siblings — must be nested
- `app/[slug]/page.tsx` does NOT catch `/Nepal-Permits/*` because `/Nepal-Permits` is a static folder under `app/`

**Regex (critical):**
- POI: `^([A-Za-z]+)_Review-g(\d+)-d(\d+)-(.+)$`
- GEO: `^([A-Za-z]+)-g(\d+)-(.+)$`

### 4.2 Geo ID Scheme (Government-backed)
977 ← Nepal (country code)
9771-9777 ← Provinces
977 + gov_district_code ← Districts (e.g., 977306 = Kathmandu)
977 + district + XX ← Cities

text

NO `place` level in Geo. Places are POIs with `category = 'place'`.

### 4.3 POI ID Scheme (Category blocks)
100000-199999 Trek
200000-299999 Hotel
300000-399999 Restaurant
400000-499999 Transport
500000-599999 Guide
600000-699999 Permit
700000-799999 Place

text

### 4.4 Permit ID Scheme (Self-referencing tree)

`Permit` table has `parentId` (nullable self-reference):
- `type = 'category'` → 4 root rows (entry, trekking, climbing, special), `parentId = null`
- `type = 'subcategory'` → child of category
- `type = 'permit'` → child of subcategory

Type hierarchy enforced in code, not DB.

`@@unique([parentId, slug])` — slug unique per parent.

### 4.5 Auth Architecture

- Auth.js v5 with Prisma adapter
- JWT sessions (not DB sessions)
- Google OAuth (`allowDangerousEmailAccountLinking: true`, scope `openid email profile`, `prompt: consent`)
- Credentials (email/password with bcrypt)
- `signIn` callback forces `user.image = profile.picture` for Google
- `jwt` callback fetches fresh `role` + `image` from DB
- `session` callback injects `id`, `role`, `picture`

### 4.6 Data Model Relationships
User 1:N Account, Session, Review, Wishlist
Geo 1:N Poi (via geoId)
Geo 1:N Geo (self-reference via parentId)
Poi 1:N Review, Wishlist
Permit 1:N Permit (self-reference via parentId)

text

Constraints:
- `Review`: `@@unique([userId, poiId])`
- `Permit`: `@@unique([parentId, slug])`
- `Wishlist`: `@@unique([userId, poiId])`

### 4.7 Sticky Layout

```tsx
<body className="min-h-[100dvh] bg-[#f8f9fa]">
  <SessionProvider>
    <WishlistProvider>
      <div className="min-h-[100dvh] flex flex-col">
        <SiteHeader />                          {/* fixed top-0 h-16 z-50 */}
        <div className="flex-1 flex flex-col pt-16">{children}</div>
        <SiteFooter />
      </div>
    </WishlistProvider>
  </SessionProvider>
</body>
SiteHeader is fixed (not sticky) — requires pt-16 on content wrapper

scroll-mt-32 on all anchor-target sections (128px clears header)

WishlistProvider wraps entire app (client component, fetches saved IDs on mount)

4.8 Navigation Tabs (current)
Header + homepage tabs:

text
Destinations · Hotels · Treks · Transports · Plan with AI · Permits
Tab 5 = "Plan with AI" (route /PlanWithAI, icon Sparkles)

Link styled with .ai-glow classs (orbiting gradient border + brightness pulse)

Icon styled with .ai-sparkle classs (scale/rotate/glow animation)

Hover: grey-silver background #d1d5db via .ai-glow:hover

CSS lives in app/globals.css (uses @property --ai-angle)

4.9 Search Bars (two)
Homepage Search (app/components/SearchBox.tsx):

Searches Geo + POI via /api/search?q=

Debounce 200ms, AbortController

Permit Search (app/components/permits/PermitSearch.tsx):

Searches Permit via /api/permits/search?q=

Overlay with backdrop on focus

Recommendations (5 popular + 4 category links) when empty

Results when 2+ chars

Matches on name, aliases (JSON via JSON_EXTRACT), description

5. FEATURES COMPLETED
✅ Geo + POI
31 geos, 30 POIs in DB

/api/search?q= returns geos + POIs

Destination pages: breadcrumb, section tabs, POI cards, empty states

POI detail pages: hero, info grid, about, reviews

5 trek POIs seeded: Everest Base Camp, Annapurna Circuit, Everest View, Upper Mustang, Annapurna Base Camp

✅ Reviews
Review table, one per user per POI

POST recomputes POI average rating

ReviewForm + ReviewList

✅ Auth
Email/password signup + login

Google OAuth with auto-linking

Profile picture saved from Google

Header dropdown (Profile, Bookings, Trips, Wishlist, Sign out)

Profile page with edit form

✅ Permits System (4 levels)
DB: 4 categories, 11 subcategories, 54 permits

Routes: hub → category → subcategory → permit detail

Hub page: 9 sections + sticky TOC + search

Detail page: photo, about, who-needs/who-doesnt, cost, where, checkpoints, documents, validity, notes, FAQs, related permits, last-updated

Search: /api/permits/search?q= raw SQL + JSON alias matching

✅ Wishlist
Wishlist table (userId, poiId, createdAt)

WishlistProvider — savedIds: Set<number>, toggle(), isSaved()

3 endpoints: /api/wishlist, /api/wishlist/ids, /api/wishlist/[poiId]

Heart button on PoiCard + PoiHero (absolute positioned, outside Link)

/wishlist page: real saved items, remove button, empty state

Optimistic updates with revert on failure

✅ Directus CMS (local only)
Docker at localhost:8055

Connected to local MySQL via host.docker.internal

Repeater interfaces: faqs, quickSummary, costDetails

Tags interfaces: whoNeeds, whoDoesnt, checkedAt, aliases, whereToGet, documents, relatedSlugs

Markdown for longDescription

Datetime for lastVerified

parentId is manual number entry (Directus can't convert Int to Many-to-One after creation)

✅ Modular Seeds (complete)
9 files under prisma/seeds/ (geo/nepal, poi/core, 7 permit modules)

prisma/seed.ts orchestrates all in order

All use upsert — safe to re-run

package.json has "prisma": { "seed": "tsx prisma/seed.ts" }

✅ Deployment (Vercel + Aiven)
Production build passing

package.json has "postinstall": "prisma generate" and "build": "prisma generate && next build"

Aiven has all 9 tables + seeded data

Live site fully functional

✅ Plan with AI (nav + placeholder)
Nav tab active with animated sparkle icon + orbiting gradient border

/PlanWithAI page shows "coming soon" placeholder

6. WHAT'S NOT BUILT YET
Page	Current State	Target
/Treks	Static placeholder	Real directory with region cards + popular treks
/Destinations	Static placeholder	Real directory of geos
/Transport	Static placeholder	Real transport listing
/PlanWithAI	Placeholder	AI-powered trip planner
/bookings, /trips	Placeholder (via dropdown)	Real booking/trip management
17 original permits still have partial content — missing longDescription, whoNeeds, whoDoesnt, checkedAt, faqs, lastVerified. The 9 batch2 permits and all 20 national parks have full content.

7. IMMEDIATE NEXT STEPS
A. Build Treks Directory (NEXT — 3 phases)
Phase A — Add 15 more treks via seed

Create prisma/seeds/poi/treks.ts (or extend poi/core.ts)

Add: Gokyo Lakes, Three Passes, Island Peak, Poon Hill, Mardi Himal, Tilicho Lake, Langtang Valley, Gosainkunda, Helambu, Manaslu Circuit, Tsum Valley, Upper Mustang, Nar Phu, Kanchenjunga Base Camp, Ghorepani

Each POI needs: poiId (100xxx block), geoId, category='trek', name, slug, description, price, rating, meta JSON (duration, difficulty, maxAltitude, bestSeason)

Phase B — Rebuild /Treks landing page

Hero: "Nepal's Best Treks"

Region cards grid: Everest, Annapurna, Langtang, Manaslu, Mustang, Kanchenjunga (use Geo districts: Solukhumbu, Kaski, Langtang, Manang, Mustang, Taplejung)

Each region card → /Treks-g{geoId}-{slug} (existing catch-all route)

Popular treks grid: all treks sorted by rating, showing card with image/name/rating/price

Phase C — Extend POI detail for treks

Current POI detail uses generic PoiHero + PoiInfo + reviews

Add a "Trek details" block that reads Poi.meta:

Duration, Difficulty, Max Altitude, Best Season, Start/End

Required Permits (linked to permit pages)

Non-trek POIs skip this block

B. Fill Content for 17 Original Permits (2–3 hrs)
Sagarmatha, ACAP, Langtang, Chitwan, TIMS, Visa, Upper Mustang, Manaslu, Upper Dolpo, Kanchenjunga, Khumbu, NMA, MoCTCA, Drone, Filming, Heritage, Adventure

Use Directus or extend seeds with longDescription, whoNeeds, whoDoesnt, checkedAt, faqs, lastVerified

C. Build Destinations Directory (2 hrs)
Same pattern as Treks but for geos

/Destinations shows provinces → districts → cities

D. Build Real "Plan with AI" (4–6 hrs)
Integrate an LLM API

Generate custom itineraries based on user input

E. Build Bookings Feature (3–4 hrs)
Booking table, form on POI pages, /bookings page

8. CODING PATTERNS & CONVENTIONS
8.1 Client vs Server Components
Server by default — no "use client" unless needed

"use client" required when using: useState, useEffect, useSession, signIn, signOut, event handlers, useRouter

Server components prefer auth() over useSession()

8.2 Next.js 16 Notes
params is a Promise — always await params

searchParams is a Promise — always await searchParams

cookies(), headers(), draftMode() are Promises

Route names can't mix literal text with brackets at same level

8.3 Tailwind
Sky-600 = primary accent

Slate = neutral palette

rounded-3xl for cards, rounded-xl for inputs

font-extrabold for headings, font-bold for buttons

8.4 Prisma
Always use prisma singleton from @/lib/prisma

Use select when possible

upsert for idempotent inserts

@@unique([parentId, slug]) for permit slug uniqueness

8.5 API Routes
POST returns { error } on 4xx/5xx, { resource } on 201

GET returns { resources: [] } or { resource }

Auth-check write endpoints with await auth()

Log unexpected errors with console.error

8.6 Forms
useState for fields, loading, error

router.refresh() on success (server data)

router.push(callbackUrl || "/") for navigation

9. THINGS A NEW AI SESSION MUST KNOW
9.1 DO NOT
Upgrade Prisma to v8

Create [geo] and [poi] folders at same level

Create [category] and [subcategory] as siblings (must be nested)

Hide empty section tabs

Put logout button in header (it's in the dropdown)

Use mt-auto on footer (use flex-1 on middle wrapper)

Paste secrets in chat

Change the geo ID scheme (977 + gov code + sequence)

Modify seed IDs (referenced by URLs)

Use <img> in production (use next/image with domain whitelist — not done yet)

Put images in app/ — must go in public/

Remove "postinstall": "prisma generate" from package.json — Vercel build will fail

Re-add "Guides" to nav — it's now "Plan with AI"

Run prisma db push --force-reset or prisma migrate reset against Aiven — it wipes all data

9.2 DO
Use await params in all Next.js 16 routes

Use category-specific POI URLs (/<Category>_Review-...)

Recompute Poi.rating after review POST/DELETE

Show count badges in tabs

Use router.refresh() after form submit

Auth-check write endpoints

Use Prisma singleton

Read this file first before writing code

Use scroll-mt-32 for anchor targets

Add reverse relations on both sides (Wishlist needs wishlist Wishlist[] on User AND Poi)

9.3 Files that must stay separated
Geo + POI pages → app/[slug]/page.tsx (ONE catch-all)

Permit pages → app/Nepal-Permits (4 nested dynamic folders)

10. ENVIRONMENT VARIABLES & ACCESS
Local .env
text
DATABASE_URL="mysql://root:Alwaysbg%40123@localhost:3306/myhimalayantrip"
AUTH_SECRET="<32-byte-base64>"
AUTH_URL="http://localhost:3000"
AUTH_TRUST_HOST=true
AUTH_GOOGLE_ID="<google-client-id>"
AUTH_GOOGLE_SECRET="<google-client-secret>"
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN="<mapbox>"
Password contains @ → URL-encode as %40 in DATABASE_URL (Prisma only, NOT Directus).

Prod (Vercel) — set in Vercel dashboard
text
DATABASE_URL="mysql://avnadmin:<pw>@mysql-mht-barungurung00-41db.f.aivencloud.com:21810/defaultdb?ssl-mode=REQUIRED"
AUTH_SECRET="<same>"
AUTH_URL="https://myhimalayantrip.com"
AUTH_TRUST_HOST=true
AUTH_GOOGLE_ID="<same>"
AUTH_GOOGLE_SECRET="<same>"
Directus Admin (local)
URL: http://localhost:8055

Email: barungurung00@gmail.com

Password: ChooseAStrongPassword123!

Local only — rotate before any public deploy

MySQL (local)
Host: localhost:3306

User: root

Password: Alwaysbg@123 (URL-encoded: Alwaysbg%40123 for Prisma only)

DB: myhimalayantrip

11. COMMANDS
bash
# Dev server
npm run dev                              # localhost:3000

# Prisma
npx prisma generate
npx prisma db push                       # local schema sync
npx prisma db seed                       # runs prisma/seed.ts
npx prisma migrate deploy                # ONLY if user explicitly confirms prod deploy

# MySQL
brew services start mysql                # start when starting work
brew services stop mysql                 # stop when done (saves battery)
mysql -u root -p -e "USE myhimalayantrip; ..."

# Directus (Docker)
cd ~/Desktop/my-ota/directus-local
docker compose up -d                     # start (localhost:8055)
docker compose down                      # stop
docker compose logs -f directus          # tail logs

# Aiven (production DB) — only when user explicitly asks
mysql -h mysql-mht-barungurung00-41db.f.aivencloud.com -P 21810 -u avnadmin -p --ssl-mode=REQUIRED

# Deploy to production
git add .
git commit -m "..."
git push origin main                     # Vercel auto-deploys
12. FIXED ISSUES (do not re-solve)
✅ VerificationToken needs id Int @id @default(autoincrement()) — Aiven requires PK

✅ Prisma 6.19.3 pinned — Prisma 8 RC breaks migrate dev

✅ Local MySQL updatedAt has DB default — ALTER TABLE Permit MODIFY COLUMN updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3); — required for Directus inserts

✅ Aiven updatedAt has same DB default

✅ Next.js 16 params is Promise — always await params

✅ Google OAuth scope openid email profile + prompt: consent

✅ Directus bootstrap requires valid TLD — use @example.com style emails

✅ Directus password must be unencoded (Alwaysbg@123 not %40)

✅ Directus parentId can't be converted to relation — manual entry

✅ Docker CLI needs PATH entry in ~/.zshrc

✅ Images must go in public/permits/ NOT app/Nepal-Permits/images/

✅ Footer sticky: min-h-[100dvh] on layout + flex-1 on middle wrapper

✅ Anchor scroll: scroll-mt-32 on all targets

✅ Next.js forbids two dynamic folders with different names at same level — fixed via single [slug] + regex parsing

✅ Vercel build requires "postinstall": "prisma generate" in package.json — Prisma Client doesn't auto-generate on Vercel otherwise

✅ Schema models must have reverse relations on both sides — Wishlist requires wishlist Wishlist[] on User AND Poi

13. STYLE GUIDE FOR RESPONSES
Explain before code — user values understanding, not just working code

One phase at a time — never dump multiple phases

Show the whole file — user pastes whole files, not diffs

Include testing steps — every change ends with "how to test"

Confirm before moving on — ask "did it work?"

Use tables — user likes structured comparisons

Explain "why" — every decision has reasoning

Keep it tight — no filler

Warn about security — no secrets in chat, URL-encode passwords, rotate exposed credentials

Visual summaries at the end — user likes recap tables

14. CURRENT PROJECT STATE — LAST UPDATED 2026-11-02
Deployed and Working (Vercel + Aiven)
✅ Auth (email + Google, profile picture, header dropdown)

✅ Geo + POI (search, destination pages, POI detail, reviews)

✅ Permits (4 levels, 54 permits, search, hub with 9 sections + TOC)

✅ Wishlist (heart button, /wishlist page, provider context)

✅ Plan with AI nav tab (animated, /PlanWithAI placeholder)

✅ Vercel build passing with postinstall: prisma generate

✅ Aiven has all 9 tables + seeded data

✅ Modular seeds (9 files under prisma/seeds/)

✅ Sticky footer + fixed header work on all pages

Local Only
Directus CMS (localhost:8055) — editing Permit table with Repeater/Tags

Not Built Yet
/Treks — static placeholder (to be rebuilt as real directory)

/Destinations — static placeholder

/Transport — static placeholder

/PlanWithAI — placeholder ("coming soon")

Real bookings, trips

Immediate Next
Build Treks directory (Phase A: add 15 treks → Phase B: landing page → Phase C: detail enhancements)

After That
Fill content for 17 partial permits

Build Destinations directory

Build real Plan with AI

Build Bookings

15. HOW TO USE THIS FILE
For a new AI session:

Read this entire file

Reply: "I've read AI_CONTEXT.md. Here's what I understand: [tech stack], [last 3 things built], [current state], [what's next]."

Wait for user's instruction before writing code

Reference relevant sections

Test after every change

Update this file when major decisions are made

For the user:

Paste this at start of new chat

Say: "This is my project. Read AI_CONTEXT.md and confirm you understand it."

AI acknowledges and continues

For updating this file:

Add completed features to Section 5

Remove completed items from Section 6

Update Section 7 with next steps

Update Section 14 with current state

Update "last updated" date at top

Full conversation history:
https://chat.deepseek.com/share/ryuxg4gf4hruktx387

End of AI_CONTEXT.md

text

## Summary of What Changed

| Section | Change |
|---|---|
| Top date | `2026-10-31` → `2026-11-02` |
| Section 1 | Removed "deploy deferred" — now deployed |
| Section 3 | All seed files listed (9 confirmed) — no "STATUS UNKNOWN" |
| Section 3 | Removed deprecated `seed-permits*.ts` references |
| Section 3 | `app/Guides/` → `app/PlanWithAI/` |
| Section 4.8 | Nav tabs + `.ai-glow` styling documented |
| Section 5 | All 54 permits, 5 trek POIs listed, modular seeds confirmed complete |
| Section 6 | Renamed to "What's Not Built Yet" — cleaner list |
| Section 7 | Treks as next (3-phase plan) |
| Section 9 | Added `postinstall`, reverse relations, force-reset warning, no "Guides" |
| Section 12 | Added Vercel `postinstall` fix + reverse relation fix |
| Section 14 | Updated to deployed state |
| No incident narrative | No force-reset stories, no password rotations, no "we broke X" |

