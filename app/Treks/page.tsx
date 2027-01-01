import { prisma } from "@/lib/prisma";
import { getRegion, regionOrder } from "@/lib/regions";
import TreksGrid from "./TreksGrid";
import HeroSlideshow from "./HeroSlideshow";

export const metadata = {
  title: "Treks in Nepal — MyHimalayanTrip",
  description:
    "Browse 20 curated treks across Nepal — from 4-day Poon Hill to 21-day Kanchenjunga.",
};

export default async function TreksPage() {
  const treks = await prisma.poi.findMany({
    where: { category: "trek", trekDetail: { isNot: null } },
    select: {
      poiId: true,
      geoId: true,
      slug: true,
      name: true,
      rating: true,
      photos: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
      trekDetail: {
        select: {
          durationDays: true,
          difficulty: true,
          maxAltitudeM: true,
          accommodationType: true,
          requiredPermitSlugs: true,
          bestSeasons: true,
          region: true,
        },
      },
    },
    orderBy: [{ rating: "desc" }, { poiId: "asc" }],
  });

  const regionCounts = new Map<string, number>();
  for (const trek of treks) {
    const slug = trek.trekDetail?.region;
    if (!slug) continue;
    regionCounts.set(slug, (regionCounts.get(slug) ?? 0) + 1);
  }
  const regions = Array.from(regionCounts, ([slug, count]) => ({
    ...getRegion(slug),
    count,
  })).sort((a, b) => regionOrder(a.slug) - regionOrder(b.slug));

  return (
    <div className="flex flex-col">
            <link rel="preload" as="image" href="/images/hero/hero-1.webp" fetchPriority="high" />
      <HeroSlideshow count={treks.length} />

      {/* <div className="h-1" /> */}

      <TreksGrid treks={treks} regions={regions} />
    </div>
  );
}
