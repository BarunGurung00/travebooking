import { prisma } from "@/lib/prisma";
import {
  parseAccommodationData,
  parseGettingThereData,
  parseRouteData,
  parseSafetyData,
} from "@/lib/trekSections";

export type TrekPhotoData = { url: string; alt: string | null; isCover: boolean };

/**
 * The single read model for a trek page. Public pages use the default
 * (drafts and dev-only demo rows excluded); a future admin preview passes
 * `{ includeDrafts: true, includeDemo: true }`.
 */
export async function getTrekPageData(
  poiId: number,
  options: { includeDrafts?: boolean; includeDemo?: boolean } = {}
) {
  const isDev = process.env.NODE_ENV !== "production";
  const poi = await prisma.poi.findUnique({
    where: { poiId },
    include: {
      geo: true,
      trekDetail: true,
      trekSections: true,
      photos: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!poi || !poi.trekDetail) return null;
  if (poi.trekDetail.status === "draft" && !options.includeDrafts) return null;

  const sections = poi.trekSections
    .filter((section) => options.includeDemo || isDev || !section.isDemo)
    .sort((a, b) => a.key.localeCompare(b.key));
  const byKey = new Map(sections.map((section) => [section.key, section]));

  const route = parseRouteData(byKey.get("route")?.data);
  const gettingThere = parseGettingThereData(byKey.get("getting-there")?.data);
  const accommodation = parseAccommodationData(byKey.get("accommodation")?.data);
  const safety = parseSafetyData(byKey.get("safety")?.data);

  const verifiedAt = byKey.get("getting-there")?.verifiedAt ?? null;

  return {
    poi,
    geo: poi.geo,
    detail: poi.trekDetail,
    photos: poi.photos.map((photo): TrekPhotoData => ({
      url: photo.url,
      alt: photo.alt,
      isCover: photo.isCover,
    })),
    route,
    gettingThere,
    accommodation,
    safety,
    transportVerifiedAt: verifiedAt
      ? verifiedAt.toLocaleDateString("en-GB", { month: "short", year: "numeric" })
      : null,
    /** Rows in the shape `TrekDetail` already accepts for section rendering. */
    sections: sections.map((section) => ({
      key: section.key,
      data: section.data,
      isDemo: section.isDemo,
      verifiedAt: section.verifiedAt
        ? section.verifiedAt.toLocaleDateString("en-GB", { month: "short", year: "numeric" })
        : null,
    })),
  };
}

export type TrekPageData = NonNullable<Awaited<ReturnType<typeof getTrekPageData>>>;
