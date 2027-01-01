# HANDOVER — Permits & Clearances section

Repo: `/Users/barun/Desktop/my-ota` · Next.js 16 (App Router) · Prisma + MySQL · brand `sky-500`
State as of the saved-permits build (2026-12-14). Read `AGENTS.md`, `AI_CONTEXT.md` §14a first.

---

## 1. Goal

Rebuild `/Nepal-Permits` and its child pages as a **DB-first** section: every block
renders from the database; missing data shows "Yet to be added" (core sections) or
is hidden (optional blocks). The future CMS only inserts rows. No hardcoded content.

Bookmarking is a first-class feature (saved permits visible in a "My" area).
Individual permit pages are deliberately **last**; category/subcategory templates
come before them.

---

## 2. Current data model

`Permit` table is a self-referencing tree:

- `type`: `category` | `subcategory` | `permit`
- `parentId` → parent row (`null` for categories)
- Unique per `(parentId, slug)`; slugs may repeat across subcategories.

Current counts: **4 tour categories + 2 new empty ones**, 11 subcategories, 56 permits
(54 original + 2 preview samples: Island Peak, Bhaktapur).

| Category | Slug | Subcategories | Permits |
|---|---|---|---|
| Entry & Visa (renamed from "Entry Permit") | `entry` | Tourist Visa | 1 |
| Trekking Permits | `trekking` | TIMS, Protected Area (21), Restricted Area (15), Local Municipality (3) | 40 |
| Climbing Permits | `climbing` | NMA Trekking Peaks (3), MoCTCA Expedition Peaks (2) | 5 |
| Special Clearances | `special` | Drone, Filming, Heritage, Adventure Sports | 8 |
| Research & Collection | `research` | — | 0 (Yet to be added) |
| Equipment & Customs | `equipment` | — | 0 (Yet to be added) |

Recently added Permit fields (migrations applied by hand, see §7):

- `requirements Json?` — `{ foreigner, saarc, nepali }` booleans, `null` = unknown.
- `arrangedBy String?` — `self` | `agency` | `both`; seeded for all 54 by subcategory
  (parks/local fees → self, restricted/climbing/drone/filming → agency, TIMS → both).

Saved permits live in their own table (migration `20261214180000_saved_permit`):

- `SavedPermit(id, userId, permitId, createdAt)` — unique `(userId, permitId)`,
  both FKs cascade. The UI still keys bookmarks by **slug** (that is what
  `TrekDetail.requiredPermitSlugs` and PermitFinder use); the API resolves slug →
  permit id. Anonymous bookmarks stay in `localStorage` and are merged into the
  account on sign-in.

`TrekDetail.region String?` was added (migration `20261214190000_trek_region`) and
filled for all 20 treks with **canonical slugs** (`everest`, `annapurna`, `langtang`,
`manaslu`, `mustang`, `eastern-himalayas`; `western-himalayas` is reserved and
currently empty). Display labels/subtitles live in `lib/regions.ts` — the DB never
stores the long names. Nar Phu is grouped under `annapurna` (the 7-region schema).
`prisma/seeds/poi/treks.ts` keeps a `TREK_REGION_BY_POI` map so a re-seed preserves
the slugs. Itineraries are untouched.

**Field fill status (54 permits):**

| Filled | Empty |
|---|---|
| costDetails, quickSummary, whereToGet, documents, validity, notes (54/54) | whoNeeds, whoDoesnt, faqs, longDescription, lastVerified (0/54) |
| requirements 2/54, relatedSlugs 15/54 | |

`lastVerified` drives the detail label (`Last verified`, falling back to `Last updated`
from `updatedAt`), the subcategory badge (subcategory row or latest permit), and the
hub hero pill (latest across the permit tree); all hidden when null.

Others: `description` (used on category/subcategory pages), `imageSrc`, `imageCaption`,
`imageAlt`, `imageCredit`, `checkpoints` (explicit location JSON; copied from legacy
`checkedAt` by migration `20261217170000_permit_checkpoints`), `notes`.

Checkpoints: subcategory pages render an optional "Where it's checked" block from
`permit.checkpoints` (falling back to `checkedAt`) grouped per permit; hidden until
seeded. Detail page uses the same field.

Structured rules/rates (migration `20261217180000_permit_rules_rates`):
- `PermitRate`: nationality (`any`/`foreigner`/`saarc`/`indian`/`chinese`/`nepali`),
  season, days, amount, currency, unit, vatNote, label, note, displayOrder. When a permit
  has rates, the subcategory comparison shows them instead of free-text `costDetails`;
  `amount = 0` renders "Free". Nationality-based rows that omit Foreign/SAARC/Nepali
  get the missing group filled as "Free"; non-nationality fee rows are left untouched.
- `Permit.minGroup`, `guideRequired`, `childPolicy`, `nrnPolicy` — the subcategory page
  renders an optional "Rules & exceptions" block from them.
- `TrekDetail.permitVariants` JSON for route variants (`[{ label, permitSlugs }]`),
  ready for multi-area crossings.
- All new fields are empty until seeded; existing pages fall back to `costDetails`.

Image slots (DB-only, migration `20261215200000_permit_image_meta`):
- `imageSrc` drives category/subcategory banners, hub category-card thumbnails, permit
  photo cards and the detail-page photo.
- `imageAlt` falls back to the item name where empty; `imageCaption` + `imageCredit`
  show under banners and the detail photo; photo cards use `imageAlt` and show
  `Photo: credit` when set.
- `PermitImage` now backs the detail gallery: multiple `document` samples plus a
  `landmark` photo. Existing `imageSrc` rows were backfilled as document images, and
  `imageSrc` remains the fallback for older records.

---

## 3. Pages & URLs

```
/Nepal-Permits                                  hub
/Nepal-Permits/[category]                       e.g. /trekking
/Nepal-Permits/[category]/[subcategory]         e.g. /trekking/protected-area
/Nepal-Permits/[category]/[subcategory]/[slug]  e.g. /trekking/tims/e-tims-registration
```

Files:

| Path | Role |
|---|---|
| `app/Nepal-Permits/layout.tsx` | sticky search band via `PermitSearchBand` at `top-16` (hub always; other permit pages below `xl`) |
| `app/Nepal-Permits/page.tsx` | hub (rewritten, DB-first) |
| `app/Nepal-Permits/[category]/page.tsx` | category page — wide DB-first template: open header, name + lead, At a glance, Overview, subcategory cards (with up to 2 example permits), nationality key, notes, banner/photo cards, previous/next; compact stats but no date (dates are detail-only) |
| `app/Nepal-Permits/[category]/[subcategory]/page.tsx` | subcategory page — same order; comparison table/cards, optional "Where it's checked", notes, banner/photo cards, sibling chips, pagination |
| `app/Nepal-Permits/[category]/[subcategory]/[slug]/page.tsx` | permit detail — wide open sections: gallery, fees, rules, eligibility, locations/docs, related links, feedback; optional seasonal/approval/extension/overlap modules |
| `app/Nepal-Permits/content.ts` | **legacy static content**; hub no longer imports it, but `DecisionGuide`, `PermitDetailBlock`, `PermitOverviewCard`, `SecondaryClearancesTable` still type-import it. Don't delete until those are migrated. |
| `app/Saved/page.tsx` | **new** — saved hub (Treks & Places | Permits tabs), server loads wishlist + permit options |
| `app/api/permits/saved/route.ts` | **new** — `GET` list, `POST` bookmark one/many (idempotent merge), `DELETE` clear |
| `app/api/permits/saved/[slug]/route.ts` | **new** — `DELETE` one bookmark, owner-scoped |

Components:

- `app/components/permits/PermitFinder.tsx` — client checker: trek select + nationality
  chips → rows with Required / Not required / Check eligibility. Issuance is a plain
  "How to get:" line ("Self-apply" / "Agency only" / "Self or agency") shown only when
  not marked not-required; not-required rows are muted with "Not required for X
  travellers." A bookmark button (same saved-permit store, tooltip + short
  "Saved successfully" toast) sits left of "Cost & details →". SAARC info list starts
  with India.
- `app/components/permits/TrekPermitMatrix.tsx` — **new** table from
  `trekDetail.requiredPermitSlugs`.
- `app/components/permits/SavedPermitsPanel.tsx` — client, reads the bookmark provider;
  shows "Saved to your account" vs "Saved on this device" + a **View all →** link.
  Removing a chip (or **Clear all**) opens `app/components/ui/ConfirmDialog.tsx` first;
  only the confirm action calls `toggleBookmark` / `clearAll`.
- `app/components/permits/PermitBookmarkProvider.tsx` — localStorage
  `mht_saved_permits` + account sync via `/api/permits/saved`; exposes
  `savedPermitIds`, `toggleBookmark`, `isBookmarked`, `saveMany`, `clearAll`, `ready`,
  `accountBacked`. On sign-in it merges the local list into `SavedPermit` and then
  replaces the local cache with the server list. Always renders children (the old
  `if (!loaded) return null` blanked the whole app in SSR).
- `app/components/saved/SavedTabs.tsx` — **new** client tabs for `/Saved`;
  permits tab is driven by the bookmark provider so removals are optimistic.
- `app/components/permits/TrekPermitMatrix.tsx` — client; groups rows by region and
  shows 8 treks per region with a "Show all N treks" button when there are more.
- `app/components/permits/PermitDirectoryCard.tsx` — **new** photo-first card
  (whole card is the permit image, heart bookmark top-right, name + facts bottom).
- `app/components/permits/PermitBanner.tsx` — **new** optional wide context image for
  category/subcategory pages (renders only when `imageSrc` is set; caption + credit).
- `app/components/permits/FloatingSavedPermits.tsx` — **new** fixed bottom-right
  saved-permits pill for category/subcategory/permit pages (hidden on hub + when empty).
  Popover lists saved names; grey bookmark icon removes after `ConfirmDialog`; links to
  `/Saved?tab=permits`. Mounted once in `app/Nepal-Permits/layout.tsx`.
- `app/components/permits/PermitBackButton.tsx` — **new** sticky top-left back arrow in
  the permits layout; uses browser history, falls back to parent route in a fresh tab.
- `app/components/permits/PermitBreadcrumbs.tsx` — shared breadcrumb trail.
- `app/components/permits/PermitOverview.tsx` — open Overview writing space fed by
  `Permit.longDescription` (uses `ui/ReadMore`; empty → "Yet to be added").
- `app/components/permits/PermitAtAGlance.tsx` — optional bullet block from
  `Permit.quickSummary`; hidden when empty.
- `app/components/permits/PermitNotes.tsx` — optional "Good to know" block from `notes`.
- `app/components/permits/PermitNationalityNote.tsx` — plain-language nationality key
  (International incl. China, SAARC incl. India except Nepal, Nepali).
- `app/components/permits/PermitInfoTip.tsx` — **new** click info popover used for
  SAARC, Cost, Validity (single entry/duration) and Arranged by (self-apply/agency).
- `app/components/permits/PermitSearchBand.tsx` — **new** sticky search wrapper; blue
  on the hub top so search sits inside the hero, switches to the page background once
  the hero scrolls past, neutral on other permit pages.
- `app/components/SiteHeader.tsx` — scoped permit search in the header at `xl+` on
  category/subcategory/permit pages (compact `PermitSearch` variant); the nav and
  `NPR / USD` are hidden there at `xl` so the header is logo + search + right-side
  profile; the sticky band remains on those pages below `xl` and always on the hub.
- `app/components/permits/PermitPagination.tsx` — bottom back link + labelled
  Previous/Next links.
- `app/components/permits/PermitGallery.tsx` — **new** document-photo gallery + lightbox:
  thumbnails when multiple photos exist.
- `app/components/permits/PermitFeedbackForm.tsx` — **new** feedback form posting to
  `/api/permits/feedback`.
- `lib/permitDetail.ts` — cached detail query + related permit/trek links.
- `app/components/permits/PermitComparison.tsx` — subcategory comparison: desktop
  table / mobile rounded cards with a "Cost & details →" footer, Cost · Validity ·
  Arranged by, links to permit pages; name filter when >5 permits, show-all when >8.
- `lib/permitPages.ts` — cached server queries for category/subcategory view models.
- `lib/permitDisplay.ts` — client-safe types/helpers (href, costDetails, arrangedBy).
- `lib/permitIcons.tsx` — shared category/subcategory icon maps (single source for
  cards/search/legacy components) + the custom Tabler trekking SVG. Icons: trekking →
  custom trekking, protected-area → ShieldPlus, restricted-area → ShieldBan,
  local-municipality → HouseHeart, expedition-peaks → MountainSnow, drone → Drone,
  filming → Clapperboard, heritage → Ticket, adventure → Kayak, tourist-visa → Stamp.
- Existing: `PermitDetail`, `PermitPhoto`, `PermitWhoNeeds`, `PermitCheckpoints`,
  `PermitFAQs`, `PermitSearch`, `PermitCategoryCard`, `SubcategoryCard`.

---

## 4. Current hub structure (after rewrites)

Order: hero → saved permits panel (hidden if none; reads the account when signed in,
local storage otherwise) → 2-column desktop grid (sticky TOC + content).

TOC: **Check my permits** (#finder) · **Browse permit types** (#categories, with every
category + subcategory nested) · **Permits by trek** (#treks) · **Permit directory**
(#directory).

Sections:

1. **Check my permits** — `PermitFinder`; one-line note "Fees and requirements differ
   for International, SAARC and Nepali travellers" + legend for the arrange badges.
   Select is capped at `26rem`, custom chevron at `right-5`. An info icon beside the
   Nationality label opens a popover with the SAARC country list (closes via its X).
2. **Browse permit types** — dynamic category cards with live permit counts and
   subcategory chips; empty categories show "Yet to be added". A category with
   `imageSrc` gets a 16:9 thumbnail in its card (currently unseeded).
3. **Permits by trek** — `TrekPermitMatrix`, grouped by `TrekDetail.region` slug;
   labels/subtitles come from `lib/regions.ts` and groups follow its canonical order
   (Everest, Annapurna, Langtang, Manaslu, Mustang, Eastern Himalayas). Permits within
   a row are comma-separated. Each region collapses to 8 treks.
4. **Permit directory** — horizontal snap scroller of `PermitDirectoryCard`s built from
   `Permit` rows that have `imageSrc` (currently 5); whole card links to the permit page.

Removed and **not** restored: "Rates by nationality" (three cards) — replaced by the
one-line note. The static intro, decision guide, LOCATIONS, DOCUMENTS, CHANGES_2026
and the hardcoded `TREK_PERMIT_ROWS` matrix are gone from the render path.

Scroll offsets: `scroll-mt-36`, TOC `sticky top-36` (header 64 + sticky search ~72,
plus a small breathing gap). Spacing tuned 2026-12-14: content column `space-y-10`
(was `space-y-16`), grid `gap-8`, TOC items `py-1` / `space-y-0.5`, nested lists
tightened. Mobile TOC stays hidden by design.

---

## 5. Known problems / open decisions

1. ~~**Bookmark persistence**~~ — **done** (2026-12-14): `SavedPermit` table, sync API,
   anonymous-merge on login, `/Saved` hub (Treks & Places | Permits), bookmark button
   on permit detail, Saved links in header/auth menu, saved counts card in Profile.
2. **Fees are unstructured** — `costDetails` mixes NPR/USD free text
   (`label`, `value`). A real checker total needs `fees[]` with
   amount/currency/per-unit/nationality. Until then the finder links to pages.
3. **TIMS contradiction** — `e-tims-registration.notes` says "NOT required in Everest
   or Annapurna since 2018", `sagarmatha-national-park.notes` says "TIMS not required
   here", yet EBC still lists e-TIMS in `requiredPermitSlugs`. Decide data fix.
4. **Category clean-up (agreed, not done)** — flatten single-child subcategories
   (TIMS, Tourist Visa), move Heritage Site Entry under Entry, split Adventure Sports,
   keep climbing caveat ("not an exhaustive peak list").
5. **Missing categories** — Research & Collection and Equipment & Customs exist but
   are empty; no permits inside yet.
6. **Permit detail data** — whoNeeds/whoDoesnt/faqs/longDescription/lastVerified are
   all empty; detail page shows "content coming soon" (legacy components). Planned
   template below.
7. **Per-permit metadata** — detail page has no `generateMetadata`; only hub has it.
8. **Office data** — `LOCATIONS` was static and removed; needs `PermitOffice`
   (address, lat/lng, hours, verifiedAt, office↔permit relation) for maps/photos.
9. **Updates feed** — `CHANGES_2026` removed; needs `PermitUpdate` table.
10. **Checkpoints** — stored in `checkedAt` JSON; clarify/rename.
11. **Guide/agency rules** — `arrangedBy` seeded heuristically; review for
    walkie-talkie/comms equipment and restricted areas.

---

## 6. Permit detail template (implemented 2026-12-22)

Wide `max-w-7xl` open section layout, no section boxes. Order: breadcrumb (Home →
Nepal Permits → category → subcategory → permit), H1 + bookmark, summary, verification
date, “Report outdated info ↓” anchor, quick-facts strip (WHO · COST · WHERE ·
ARRANGED BY); optional Overview; visuals (document gallery + landmark); Cost & fees;
optional seasonal matrix, extension, approval chain; eligibility split; location cards
+ documents; overlaps/warnings; notes; related permits/treks; checkpoints; FAQs;
feedback form.

Data additions in migration `20261222200000_permit_detail_modules`:
- `PermitImage` (kind `document` | `landmark`, multiple rows; document gallery shows
  lightbox when >1; existing `imageSrc` rows backfilled).
- `PermitLocation` (office/counter cards with image, maps, hours, payment, note; later `role` badge).
- `PermitFeedback` + `/api/permits/feedback` (community corrections).
- `Permit.extensionRule`, `groupNote`, `approvalChain`, `overlapNotes`;
  `PermitRate.extraDayAmount`.
- `approvalChain` JSON = `{ steps: string[]; leadTimeDays: string }`;
  `overlapNotes` JSON = `{ replaces?: string[]; combineWith?: string[]; warnings?: string[] }`.

Empty core sections → “Yet to be added”; optional modules hidden. Shared empty component:
`app/components/ui/SectionEmpty.tsx` (used on trek pages too).

Related treks: `trekDetail.requiredPermitSlugs` array contains the permit slug, then
resolve POI URL `/Trek_Review-g<geoId>-d<poiId>-<slug>`. Curated links can also be set
in `Permit.relatedTrekSlugs` (migration `20261222210000_permit_related_treks`).

Preview sample permits: `prisma/seeds/permit/permit-detail-samples.ts`
(`npm run seed:permit-samples`); maps sample slugs into existing tree and creates
Island Peak + Bhaktapur. Placeholder assets live in `public/images/permits` and
`public/images/landmarks`.

Latest detail UX (2026-12-23): nationality price strip, 2-column metadata grid,
bordered seasonal matrix, `locationMode` intros + location `role` badges (Sagarmatha
`any_one`; CAAN `in_sequence`), "Along the route" moved below main info, empty
Overview hidden, multi-photo document grid, and duplicate Good to know notes hidden
when they overlap warnings. The navbar `NPR / USD` control is still visual-only (not
wired to a currency context). Payment method shows under the price strip; optional
time/constraint rows (`durationType`, base/max days, advance notice) appear only when
populated. Info-tip panels are portalled to body with fixed positioning, so
overflow-hidden cards no longer clip them. Sample content now includes the Tourist
Visa duration matrix, advance-nationality list, land-border/online e-Visa counters,
Manaslu/Island agency-only location copy, Island guide-ratio + garbage-deposit
fields, Bhaktapur USD/NTB notes, and CAAN fee/approval-chain details. Overlap links
live inside the existing `overlapNotes` JSON as an optional `links[]` array.
Connected permit/trek minimalist image cards render below the unchanged plain-text
related-links block; permit cards use lowercase `/nepal-permits/...` URLs, which
`next.config.ts` rewrites to the existing `/Nepal-Permits` route tree.

---

## 7. Repo conventions / gotchas

- **Prisma drift:** `prisma migrate dev` wants to reset because of unrelated Directus
  tables. Do **not** reset. Add a migration folder by hand, then:
  `npx prisma db execute --file <migration.sql> --schema prisma/schema.prisma`
  → `npx prisma migrate resolve --applied <name>` → `npx prisma generate`.
- **Restart the dev server** after `prisma generate` (stale client → "Unknown field").
- **Don't alter** existing trek/itinerary data unless asked; migrations must be additive.
- Verify with `npx tsc --noEmit`, `npx eslint <files>`, `npm run build`.
- Brand: sky-500 accent, neutral slate structure; no new colors.
- The trek page is the design reference: DB-first sections, `Yet to be added`,
  sticky TOC, mobile full-bleed cards, `scroll-mt-40`.

Migrations added in this phase:

- `20261212173000_permit_requirements` (`Permit.requirements`)
- `20261214170000_permit_arranged_by` (`Permit.arrangedBy`)
- `20261214180000_saved_permit` (`SavedPermit` table)
- `20261214190000_trek_region` (`TrekDetail.region`)
- `20261214191000_trek_region_values` (fills canonical region slugs for the 20 seeded treks; idempotent)
- `20261215200000_permit_image_meta` (`Permit.imageAlt`, `Permit.imageCredit`)
- `20261217170000_permit_checkpoints` (`Permit.checkpoints`; copies legacy `checkedAt`)
- `20261217180000_permit_rules_rates` (`PermitRate`; `Permit` rule fields; `TrekDetail.permitVariants`)
- `20261222010000_permit_rate_vat` (`PermitRate.vatNote`)
- `20261222200000_permit_detail_modules` (`PermitImage`, `PermitLocation`, `PermitFeedback`, rule/extension/overlap fields, `PermitRate.extraDayAmount`; backfills existing images)
- `20261222210000_permit_related_treks` (`Permit.relatedTrekSlugs`)
- `20261223000000_permit_detail_ux` (`Permit.locationMode`, `Permit.vatNote`, `PermitLocation.role`)
- `20261223010000_permit_duration_constraints` (`Permit.durationType`, `baseDurationDays`, `maxDurationDays`, `reentryRule`, `paymentMethod`, `advanceNoticeDays`)
- `20261223020000_permit_constraint_content` (`Permit.advanceNationalities`, `advanceApplicationNote`, `guideRatio`, `garbageDeposit`)

---

## 8. Suggested next steps (in order)

1. ~~**SavedPermit + Saved hub**~~ — **done** (see §5.1).
2. ~~**Category + subcategory templates**~~ — **done** (redesigned 2026-12-15):
   wide open layout, name → Overview writing space, optional At a glance/notes,
   comparison table/mobile rows, photo cards, nationality key, Previous/Next
   pagination, empty states, generateMetadata.
3. **Permit detail template** — sections above, metadata, related permits/treks.
4. **Fees structure** — migrate `costDetails` to structured fees, then wire costs and
   totals into `PermitFinder`.
5. **Offices + updates** — new tables, maps, verified dates.
6. **Data pass** — fill requirements (54), whoNeeds/whoDoesnt/faqs/longDescription,
   `lastVerified`; fix the TIMS contradiction.

**Read-only data audit (2026-12-14):** category `longDescription` 0/6 and
subcategory `longDescription` 0/11 (so every Overview shows "Yet to be added");
`faqs` 0/17 on categories/subcategories; `requirements` 2/54; `whoNeeds` 0/54.
Same-name chains: `Tourist Visa → Tourist Visa` and `E-TIMS Registration → E-TIMS
Registration`. Legacy `Poi` permit rows (`TIMS Card`, `Sagarmatha National Park
Permit`) duplicate canonical `Permit` rows. Subcategory counts: TIMS 1, Tourist Visa 1,
Heritage 2, Adventure Sports 2, Drone 2, Filming 2, Expedition Peaks 2, Local
Municipality 3, Trekking Peaks 3, Restricted Area 15, Protected Area 21.

Open questions for the user:

- Fee structure: migrate now or keep free text until detail pages?
- `arrangedBy` values per permit: review the heuristic seed.
- Should "Permits by trek" and "Permit directory" stay on the hub long-term?
