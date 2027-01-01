import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSectionByKey } from "@/lib/sections";
import { buildBreadcrumb, poiCategoryKey, type GeoRow } from "@/lib/geo";
import Breadcrumb from "@/app/components/Breadcrumb";
import SectionTabs from "@/app/components/SectionTabs";
import PoiCard from "@/app/components/poi/PoiCard";
import EmptySection from "@/app/components/EmptySection";
import PoiHero from "@/app/components/poi/PoiHero";
import PoiInfo from "@/app/components/poi/PoiInfo";
import TrekDetail from "@/app/components/poi/TrekDetail";
import ReviewForm from "@/app/components/review/ReviewForm";
import ReviewList, { type ReviewWithUser } from "@/app/components/review/ReviewList";
import SimilarTreks from "@/app/components/treks/SimilarTreks";
import { rankSimilar } from "@/lib/similarTreks";
import { getTrekPageData } from "@/lib/trekPageData";
import { toRateRows } from "@/lib/permitRates";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const match = slug.match(/^Trek_Review-g(\d+)-d(\d+)-(.+)$/);
  if (!match) return {};

  const poiId = Number(match[2]);
  const poi = await prisma.poi.findUnique({
    where: { poiId },
    include: {
      geo: true,
      trekDetail: true,
      photos: { orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }], take: 1 },
    },
  });
  if (!poi || poi.category !== "trek" || !poi.trekDetail) return {};

  const detail = poi.trekDetail;
  const title =
    detail.seoTitle ??
    `${poi.name} — ${detail.durationDays} days, ${detail.maxAltitudeM.toLocaleString()} m | MyHimalayanTrip`;
  const description =
    detail.seoDescription ??
    poi.description ??
    `${poi.name} in ${poi.geo.name}: itinerary, permits, costs, best season and safety.`;
  const url = `${SITE_URL}/Trek_Review-g${poi.geo.geoId}-d${poi.poiId}-${poi.slug}`;
  const image = poi.photos[0]?.url ?? `/treks/${poi.slug}-1.webp`;
  const absoluteImage = image.startsWith("http") ? image : `${SITE_URL}${image}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      images: [{ url: absoluteImage, alt: poi.name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [absoluteImage],
    },
  };
}

export default async function CatchAllPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: raw } = await params;

  // ─── Format 1: POI page ───
  // "Trek_Review-g97710301-d100001-everest-base-camp-trek"
  const poiMatch = raw.match(/^([A-Za-z]+)_Review-g(\d+)-d(\d+)-(.+)$/);
  if (poiMatch) {
    return renderPoiPage(poiMatch);
  }

  // ─── Format 2: Geo section page ───
  // "Tourism-g97740501-pokhara"
  const geoMatch = raw.match(/^([A-Za-z]+)-g(\d+)-(.+)$/);
  if (geoMatch) {
    return renderGeoPage(geoMatch);
  }

  notFound();
}

// ═══════════════════════════════════════════════════
// GEO PAGE
// ═══════════════════════════════════════════════════

async function renderGeoPage(match: RegExpMatchArray) {
  const [, sectionKey, geoIdStr, slug] = match;
  const geoIdNum = Number(geoIdStr);
  if (!Number.isFinite(geoIdNum)) notFound();

  const sectionConfig = getSectionByKey(sectionKey);
  if (!sectionConfig) notFound();

  const geo = await prisma.geo.findUnique({
    where: { geoId: geoIdNum },
    select: {
      geoId: true,
      parentId: true,
      name: true,
      type: true,
      slug: true,
    },
  });
  if (!geo) notFound();

  if (geo.slug !== slug) {
    redirect(`/${sectionConfig.key}-g${geo.geoId}-${geo.slug}`);
  }

  const grouped = await prisma.poi.groupBy({
    by: ["category"],
    where: { geoId: geoIdNum },
    _count: { _all: true },
  });
  const counts: Record<string, number> = {};
  for (const g of grouped) {
    counts[g.category] = g._count._all;
  }

  const pois = await prisma.poi.findMany({
    where: {
      geoId: geoIdNum,
      ...(sectionConfig.category ? { category: sectionConfig.category } : {}),
    },
    include: { geo: true },
    orderBy: [{ rating: "desc" }, { poiId: "asc" }],
  });

  const breadcrumb = await buildBreadcrumb(geo as GeoRow);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
      <Breadcrumb items={breadcrumb} />

      <div className="mt-2 mb-6">
        <h1 className="text-3xl font-black text-slate-900">
          {sectionConfig.category === null
            ? geo.name
            : `${sectionConfig.label} in ${geo.name}`}
        </h1>
        <p className="text-sm text-slate-500 mt-1 capitalize">
          {geo.type} · {pois.length} {pois.length === 1 ? "result" : "results"}
        </p>
      </div>

      <SectionTabs
        geo={geo as GeoRow}
        activeSection={sectionConfig.key}
        counts={counts}
      />

      <div className="mt-8">
        {pois.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {pois.map((poi) => (
              <PoiCard key={poi.poiId} poi={poi} />
            ))}
          </div>
        ) : (
          <EmptySection section={sectionConfig.key} geo={geo as GeoRow} />
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════
// POI PAGE
// ═══════════════════════════════════════════════════

async function renderPoiPage(match: RegExpMatchArray) {
  const [, , geoIdStr, poiIdStr, slug] = match;
  const geoIdNum = Number(geoIdStr);
  const poiIdNum = Number(poiIdStr);
  if (!Number.isFinite(geoIdNum) || !Number.isFinite(poiIdNum)) notFound();

  const poi = await prisma.poi.findUnique({
    where: { poiId: poiIdNum },
    include: { geo: true, trekDetail: true },
  });
  if (!poi) notFound();

  if (poi.slug !== slug) {
    const catTitle = poiCategoryKey(poi.category);
    redirect(`/${catTitle}_Review-g${poi.geo.geoId}-d${poi.poiId}-${poi.slug}`);
  }

  const reviews = await prisma.review.findMany({
    where: { poiId: poiIdNum },
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: { id: true, name: true, image: true },
      },
    },
  });

  // ─── TREK BRANCH ───
  if (poi.category === "trek" && poi.trekDetail) {
    const permitSlugsForTrek = Array.isArray(poi.trekDetail.requiredPermitSlugs)
      ? (poi.trekDetail.requiredPermitSlugs as string[])
      : [];

    const [trekCandidates, savedCount, pageData, permitRows] = await Promise.all([
      prisma.poi.findMany({
        where: { category: "trek", poiId: { not: poi.poiId } },
        select: {
          poiId: true,
          geoId: true,
          slug: true,
          name: true,
          rating: true,
          price: true,
          trekDetail: {
            select: {
              durationDays: true,
              difficulty: true,
              maxAltitudeM: true,
              accommodationType: true,
              requiredPermitSlugs: true,
            },
          },
          geo: { select: { name: true } },
          photos: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
        },
      }),
      prisma.wishlist.count({ where: { poiId: poi.poiId } }),
      getTrekPageData(poi.poiId),
      prisma.permit.findMany({
        where: { slug: { in: permitSlugsForTrek } },
        select: { slug: true, name: true, costDetails: true, requirements: true },
      }),
    ]);

    if (!pageData) notFound();

    const similarTreks = rankSimilar(pageData.poi, trekCandidates, 3);
    const trekPoi = { ...pageData.poi, trekDetail: pageData.detail };

    const breadcrumbJsonLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Treks", item: `${SITE_URL}/Treks` },
        {
          "@type": "ListItem",
          position: 3,
          name: poi.geo.name,
          item: `${SITE_URL}/Tourism-g${poi.geo.geoId}-${poi.geo.slug}`,
        },
        { "@type": "ListItem", position: 4, name: poi.name },
      ],
    };

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <TrekDetail poi={trekPoi} savedCount={savedCount} trekSections={pageData.sections} photos={pageData.photos} permitRates={toRateRows(
          permitSlugsForTrek
            .map((slug) => permitRows.find((permit) => permit.slug === slug))
            .filter((permit): permit is (typeof permitRows)[number] => Boolean(permit))
        )} />
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 min-w-0">
          <SimilarTreks treks={similarTreks} />
        </div>
      </>
    );
  }

  // ─── GENERIC POI ───
  const geo = {
    geoId: poi.geo.geoId,
    parentId: poi.geo.parentId,
    name: poi.geo.name,
    type: poi.geo.type,
    slug: poi.geo.slug,
  };
  const geoChain = await buildBreadcrumb(geo as GeoRow);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Breadcrumb
        items={[
          ...geoChain,
          {
            geoId: -1,
            parentId: null,
            name: poi.name,
            type: poi.category,
            slug: poi.slug,
          },
        ]}
      />

      <div className="mt-2">
        <PoiHero poi={poi} />
      </div>

      <div className="mt-6">
        <PoiInfo poi={poi} />
      </div>

      {poi.description && (
        <div className="mt-8 bg-white rounded-3xl border border-slate-200 p-6">
          <h2 className="text-lg font-black text-slate-900 mb-3">About</h2>
          <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
            {poi.description}
          </p>
        </div>
      )}

      <div className="mt-8 space-y-6">
        <ReviewForm poiId={poi.poiId} />
        <ReviewList reviews={reviews as ReviewWithUser[]} />
      </div>
    </div>
  );
}
