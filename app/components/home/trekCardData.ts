export type HomeTrek = {
  poiId: number;
  geoId: number;
  slug: string;
  name: string;
  rating: number | null;
  description: string | null;
  photos: { url: string }[];
  trekDetail: {
    durationDays: number;
    difficulty: string;
    maxAltitudeM: number;
    region: string | null;
    bestSeasons: unknown;
    requiredPermitSlugs: unknown;
    accommodationType: string | null;
    coverImage: string | null;
    routeSummary: string | null;
  } | null;
};

export function trekHref(trek: Pick<HomeTrek, "poiId" | "geoId" | "slug">) {
  return `/Trek_Review-g${trek.geoId}-d${trek.poiId}-${trek.slug}`;
}

export function trekImage(trek: HomeTrek) {
  return (
    trek.photos[0]?.url ??
    trek.trekDetail?.coverImage ??
    `/treks/${trek.slug}-1.webp`
  );
}
