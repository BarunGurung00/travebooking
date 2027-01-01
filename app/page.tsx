import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  PencilLine,
  Plane,
  Plus,
  Sparkles,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getRegion } from "@/lib/regions";
import {
  formatPermitDate,
  permitHref,
  readCostDetails,
  type PermitPhotoCardData,
} from "@/lib/permitDisplay";
import HomeHero from "@/app/components/home/HomeHero";
import CompactTrekCard from "@/app/components/home/CompactTrekCard";
import { trekHref } from "@/app/components/home/trekCardData";
import PermitDirectoryCard from "@/app/components/permits/PermitDirectoryCard";

export const metadata: Metadata = {
  title: "MyHimalayanTrip — Treks, permits and trip planning for Nepal",
  description:
    "Find your next Nepal trek, check permit fees, compare flights and plan a day-by-day itinerary with AI.",
};

const FEATURED_TREK_SLUGS = [
  "everest-base-camp-trek",
  "annapurna-circuit-trek",
  "manaslu-circuit-trek",
  "upper-mustang-trek",
];

const FEATURED_PERMIT_SLUGS = [
  "e-tims-registration",
  "sagarmatha-national-park",
  "annapurna-conservation-area",
  "manaslu",
];

const PERMIT_MATRIX_SLUGS = [
  "everest-base-camp-trek",
  "annapurna-circuit-trek",
  "manaslu-circuit-trek",
];

type Season = {
  key: "winter" | "spring" | "autumn";
  label: string;
  heading: string;
  blurb: string;
};

const SEASONS: Record<number, Season> = {
  12: {
    key: "winter",
    label: "Winter",
    heading: "Winter trails, quiet teahouses.",
    blurb:
      "Clear skies, quiet trails and the lower routes at their best — high passes stay snowbound.",
  },
  1: {
    key: "winter",
    label: "Winter",
    heading: "Winter trails, quiet teahouses.",
    blurb:
      "Clear skies, quiet trails and the lower routes at their best — high passes stay snowbound.",
  },
  2: {
    key: "winter",
    label: "Winter",
    heading: "Winter trails, quiet teahouses.",
    blurb:
      "Clear skies, quiet trails and the lower routes at their best — high passes stay snowbound.",
  },
  3: {
    key: "spring",
    label: "Spring",
    heading: "Spring trails, rhododendrons in bloom.",
    blurb:
      "The classic season: warming days, flowering forests and long mountain views.",
  },
  4: {
    key: "spring",
    label: "Spring",
    heading: "Spring trails, rhododendrons in bloom.",
    blurb:
      "The classic season: warming days, flowering forests and long mountain views.",
  },
  5: {
    key: "spring",
    label: "Spring",
    heading: "Spring trails, rhododendrons in bloom.",
    blurb:
      "The classic season: warming days, flowering forests and long mountain views.",
  },
  9: {
    key: "autumn",
    label: "Autumn",
    heading: "Autumn trails, the clearest views.",
    blurb:
      "Post-monsoon skies and crisp air — the busiest and most reliable season of the year.",
  },
  10: {
    key: "autumn",
    label: "Autumn",
    heading: "Autumn trails, the clearest views.",
    blurb:
      "Post-monsoon skies and crisp air — the busiest and most reliable season of the year.",
  },
  11: {
    key: "autumn",
    label: "Autumn",
    heading: "Autumn trails, the clearest views.",
    blurb:
      "Post-monsoon skies and crisp air — the busiest and most reliable season of the year.",
  },
};

const AI_FEATURES = [
  {
    icon: Compass,
    title: "Explore",
    copy: "A day-by-day timeline of your trip.",
  },
  {
    icon: PencilLine,
    title: "Edit",
    copy: "Reorder, change or remove any stop.",
  },
  {
    icon: Plus,
    title: "Make it yours",
    copy: "Add your own places, notes and days.",
  },
];

function seasonKeysOf(trek: { trekDetail?: { bestSeasons?: unknown } | null }) {
  const seasons = trek.trekDetail?.bestSeasons;
  return Array.isArray(seasons) ? seasons.map((value) => String(value).toLowerCase()) : [];
}

export default async function Home() {
  // The seasonal rail depends on today's month, so render this page per request.
  await connection();

  const [treks, permits, latestVerified] = await Promise.all([
    prisma.poi.findMany({
      where: { category: "trek", trekDetail: { isNot: null } },
      select: {
        poiId: true,
        geoId: true,
        slug: true,
        name: true,
        rating: true,
        description: true,
        photos: {
          select: { url: true },
          orderBy: { sortOrder: "asc" },
          take: 1,
        },
        trekDetail: {
          select: {
            durationDays: true,
            difficulty: true,
            maxAltitudeM: true,
            region: true,
            bestSeasons: true,
            requiredPermitSlugs: true,
            accommodationType: true,
            coverImage: true,
            routeSummary: true,
            status: true,
          },
        },
      },
      orderBy: [{ rating: "desc" }, { poiId: "asc" }],
    }),
    prisma.permit.findMany({
      where: { type: "permit" },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        imageSrc: true,
        imageAlt: true,
        imageCredit: true,
        costDetails: true,
        validity: true,
        lastVerified: true,
        parent: {
          select: {
            slug: true,
            name: true,
            parent: { select: { slug: true, name: true } },
          },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
    prisma.permit.aggregate({
      where: { type: { in: ["category", "subcategory", "permit"] } },
      _max: { lastVerified: true },
    }),
  ]);

  const publishedTreks = treks.filter(
    (trek) => trek.trekDetail && trek.trekDetail.status !== "draft"
  );
  const treksBySlug = new Map(publishedTreks.map((trek) => [trek.slug, trek]));

  // Curated featured order with a graceful fallback to the best-rated treks.
  const featuredTreks: typeof publishedTreks = [];
  const seenFeatured = new Set<number>();
  for (const slug of FEATURED_TREK_SLUGS) {
    const trek = treksBySlug.get(slug);
    if (trek && !seenFeatured.has(trek.poiId)) {
      featuredTreks.push(trek);
      seenFeatured.add(trek.poiId);
    }
  }
  for (const trek of publishedTreks) {
    if (featuredTreks.length >= 4) break;
    if (!seenFeatured.has(trek.poiId)) {
      featuredTreks.push(trek);
      seenFeatured.add(trek.poiId);
    }
  }

  // Permits are small enough to read once; the hub uses the same shape.
  const permitBySlug = new Map<
    string,
    { name: string; href: string; row: (typeof permits)[number] }
  >();
  for (const permit of permits) {
    const categorySlug = permit.parent?.parent?.slug;
    const subcategorySlug = permit.parent?.slug;
    if (!categorySlug || !subcategorySlug) continue;
    permitBySlug.set(permit.slug, {
      name: permit.name,
      href: permitHref(categorySlug, subcategorySlug, permit.slug),
      row: permit,
    });
  }

  const featuredPermits = FEATURED_PERMIT_SLUGS.flatMap((slug) => {
    const entry = permitBySlug.get(slug);
    const permit = entry?.row;
    if (!entry || !permit?.imageSrc || !permit.parent?.parent) return [];
    const costs = readCostDetails(permit.costDetails);
    const firstCost = costs[0];
    const fee = firstCost
      ? `${firstCost.label ? `${firstCost.label}: ` : ""}${firstCost.value}`
      : null;
    const card: PermitPhotoCardData = {
      name: permit.name,
      slug: permit.slug,
      href: entry.href,
      imageSrc: permit.imageSrc,
      imageAlt: permit.imageAlt,
      imageCredit: permit.imageCredit,
      description: permit.description,
      fee,
      validity: permit.validity,
      categoryName: permit.parent.parent.name,
    };
    return [card];
  });

  // "Right now" uses the same season labels stored on each trek.
  const monthNumber = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kathmandu",
      month: "numeric",
    }).format(new Date())
  );
  const monthName = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kathmandu",
    month: "long",
  }).format(new Date());
  const season = SEASONS[monthNumber];
  const seasonalTreks = season
    ? publishedTreks
        .filter((trek) =>
          seasonKeysOf(trek).some((label) => label.includes(season.key))
        )
        .slice(0, 4)
    : [];

  // Compact trek → permits lookup for three headline routes.
  const permitMatrix = PERMIT_MATRIX_SLUGS.flatMap((slug) => {
    const trek = treksBySlug.get(slug);
    if (!trek?.trekDetail) return [];
    const permitSlugs = Array.isArray(trek.trekDetail.requiredPermitSlugs)
      ? (trek.trekDetail.requiredPermitSlugs as unknown[]).filter(
          (value): value is string => typeof value === "string"
        )
      : [];
    const required = permitSlugs.flatMap((permitSlug) => {
      const permit = permitBySlug.get(permitSlug);
      return permit ? [permit] : [];
    });
    if (required.length === 0) return [];
    return [
      {
        name: trek.name,
        href: trekHref(trek),
        permits: required.map((permit) => ({
          name: permit.name,
          href: permit.href,
        })),
      },
    ];
  });

  const latestVerifiedLabel = latestVerified._max.lastVerified
    ? formatPermitDate(latestVerified._max.lastVerified)
    : null;

  const popular = [
    ...["everest-base-camp-trek", "annapurna-circuit-trek", "langtang-valley-trek"].flatMap(
      (slug) => {
        const trek = treksBySlug.get(slug);
        return trek
          ? [{ label: trek.name.replace(/ Trek$/, ""), href: trekHref(trek) }]
          : [];
      }
    ),
    { label: "TIMS & permits", href: "/Nepal-Permits" },
  ];

  return (
    <div className="flex flex-col">
      <HomeHero
        popular={popular}
        trekCount={publishedTreks.length}
        permitCount={permits.length}
      />

      <section id="featured-treks" className="bg-white pb-12 pt-4 sm:pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-600">
                Start here
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Featured treks
              </h2>
            </div>
            <Link
              href="/Treks"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-600 transition-colors hover:text-sky-800"
            >
              Browse all treks
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
            {featuredTreks.slice(0, 4).map((trek) => (
              <CompactTrekCard
                key={trek.poiId}
                trek={trek}
                regionName={getRegion(trek.trekDetail?.region).name}
              />
            ))}
          </div>
        </div>
      </section>

      {season && seasonalTreks.length > 0 && (
        <section id="right-now" className="bg-[#f8f9fa] py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-600">
                  Right now · {monthName}
                </p>
                <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  {season.heading}
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
                  {season.blurb}
                </p>
              </div>
              <Link
                href="/Treks"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-600 transition-colors hover:text-sky-800"
              >
                All {publishedTreks.length} treks
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
              {seasonalTreks.map((trek) => (
                <CompactTrekCard
                  key={trek.poiId}
                  trek={trek}
                  regionName={getRegion(trek.trekDetail?.region).name}
                  badge={season.label}
                />
              ))}
              {seasonalTreks.length < 4 && (
                <Link href="/Treks" className="group block">
                  <div className="flex aspect-[4/3] items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white">
                    <ArrowUpRight className="h-6 w-6 text-sky-600 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                  <div className="pt-2">
                    <h3 className="text-[14px] font-bold text-slate-900 group-hover:text-sky-700 sm:text-[15px]">
                      See all {publishedTreks.length} treks
                    </h3>
                    <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
                      Filter by region, season and difficulty
                    </p>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      <section id="permits" className="bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-600">
                Permits &amp; paperwork
              </p>
              <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Paperwork, sorted.
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">
                TIMS, park entry and restricted-area permits — with fees by
                nationality and who arranges them.
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 sm:items-end">
              {latestVerifiedLabel && (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-500">
                  Fees checked {latestVerifiedLabel}
                </span>
              )}
              <Link
                href="/Nepal-Permits"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-600 transition-colors hover:text-sky-800"
              >
                Check all {permits.length} permits
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {featuredPermits.length > 0 && (
            <div className="-mx-4 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
              {featuredPermits.map((permit) => (
                <PermitDirectoryCard key={permit.slug} permit={permit} />
              ))}
            </div>
          )}

          {permitMatrix.length > 0 && (
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Permits for the treks you&apos;re eyeing
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    A quick look at what each route needs.
                  </p>
                </div>
                <Link
                  href="/Nepal-Permits#treks"
                  className="text-xs font-bold text-sky-600 hover:text-sky-800"
                >
                  Permits by trek →
                </Link>
              </div>
              <ul className="mt-4 divide-y divide-slate-200">
                {permitMatrix.map((row) => (
                  <li
                    key={row.href}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <Link
                      href={row.href}
                      className="text-sm font-bold text-slate-900 hover:text-sky-700"
                    >
                      {row.name}
                    </Link>
                    <div className="flex flex-wrap gap-1.5">
                      {row.permits.map((permit) => (
                        <Link
                          key={permit.href}
                          href={permit.href}
                          className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-sky-300 hover:text-sky-700"
                        >
                          {permit.name}
                        </Link>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section
        id="plan-with-ai"
        className="flex min-h-[100dvh] w-full items-center border-t border-slate-100 bg-gradient-to-b from-white via-sky-50/40 to-white py-16 sm:py-20"
      >
        <div className="mx-auto grid w-full max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
            <Image
              src="/images/home/planner-editor.webp"
              alt="The MyHimalayanTrip itinerary editor showing a two-day Pokhara plan next to a map"
              width={1600}
              height={858}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="h-auto w-full rounded-xl"
            />
          </div>

          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-sky-600">
              <Sparkles className="w-4 h-4 ai-sparkle-rainbow ai-sparkle" />
              Plan with AI
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Explore it. Edit it.
              <br />
              <span className="text-sky-600">Make it yours.</span>
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
              Tell us your dates, pace and what you want to see. We draft a
              day-by-day Nepal itinerary — then you can reorder days, swap stops,
              add your own places and save it.
            </p>

            <div className="mt-5 space-y-3">
              {AI_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                      <Icon className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {feature.title}
                      </p>
                      <p className="text-xs leading-relaxed text-slate-500">
                        {feature.copy}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/PlanWithAI"
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-500 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-600"
              >
                Plan with AI
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/PlanWithAI#samples"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-700"
              >
                Try a sample itinerary
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="flights" className="bg-[#f8f9fa] py-12 sm:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-sky-600">
              <Plane className="w-4 h-4" />
              Flights
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Fly in. Trek out.
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">
              Search flights to Kathmandu and across Nepal, then get straight to
              the trail.
            </p>
            <Link
              href="/Flights"
              className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-sky-500 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-sky-600"
            >
              Find flights
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="relative aspect-[16/9] overflow-hidden rounded-2xl bg-slate-200">
            <Image
              src="/images/hero/hero-4.webp"
              alt="A Himalayan ridge at dawn"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
