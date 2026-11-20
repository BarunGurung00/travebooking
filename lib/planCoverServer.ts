import fs from "node:fs";
import path from "node:path";
import { coverForPlan, DEFAULT_COVER } from "@/lib/planCover";
import { mapboxThumb } from "@/lib/stopImage";

/** Local asset check — server-only (uses fs). */
function assetExists(p: string): boolean {
  if (/^https?:\/\//.test(p)) return true;
  if (!p.startsWith("/")) return false;
  return fs.existsSync(path.join(process.cwd(), "public", p));
}

export type CoverDay = {
  lat?: number;
  lng?: number;
  title?: string;
  location?: string;
  blocks?: { image?: string }[];
};

/**
 * Cover for a stored plan:
 *   explicit photo -> a stop photo from day 1 -> region photo
 *   -> live map thumbnail of day 1 -> default artwork
 *
 * The asset check matters: a region photo like /images/kathmandu.jpg may not be
 * uploaded yet, and returning it would render as the default anyway.
 */
export function resolvePlanCover(
  stored: string | null | undefined,
  input: { title?: string | null; destination?: string | null; days?: CoverDay[] | null }
): string {
  const days = input.days ?? [];

  if (stored && stored !== DEFAULT_COVER && assetExists(stored)) return stored;

  const stopPhoto = days
    .flatMap((d) => d.blocks ?? [])
    .map((b) => b?.image)
    .find((v): v is string => typeof v === "string" && /^https?:\/\//.test(v));
  if (stopPhoto) return stopPhoto;

  const first = days[0];
  const region = coverForPlan({
    title: input.title ?? null,
    destination: input.destination ?? null,
    lat: first?.lat,
    lng: first?.lng,
    dayText: days.map((d) => `${d.title ?? ""} ${d.location ?? ""}`).join(" "),
  });
  if (assetExists(region)) return region;

  const thumb = mapboxThumb(first?.lat ?? 0, first?.lng ?? 0, 800, 500);
  if (thumb && typeof first?.lat === "number" && typeof first?.lng === "number") return thumb;

  return DEFAULT_COVER;
}
