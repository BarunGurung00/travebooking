/**
 * Single source of truth for trek writes: the same object shape an admin form
 * will submit, validated before anything reaches Prisma. Reads use the parser
 * functions in `trekSections.ts`; writes use this.
 */

import {
  parseAccommodationData,
  parseCostsData,
  parseGettingThereData,
  parseRouteData,
  parseSafetyData,
  parseSeasonsData,
} from "@/lib/trekSections";

export const DIFFICULTIES = ["Easy", "Moderate", "Challenging", "Strenuous"] as const;
export const TREK_SECTION_KEYS = ["route", "getting-there", "accommodation", "safety", "seasons", "costs"] as const;

export type TrekSectionKey = (typeof TREK_SECTION_KEYS)[number];

export type TrekPhotoInput = {
  url: string;
  alt?: string | null;
  sortOrder?: number;
  isCover?: boolean;
};

export type TrekWriteInput = {
  geoId: number;
  name: string;
  slug: string;
  description?: string | null;
  price?: number | null;
  rating?: number | null;

  durationDays: number;
  difficulty: (typeof DIFFICULTIES)[number];
  maxAltitudeM: number;
  distanceKm?: number | null;
  startPoint: string;
  endPoint: string;
  bestSeasons: string[];
  accommodationType?: string | null;
  routeSummary?: string | null;
  requiredPermitSlugs: string[];
  itinerary?: unknown[] | null;

  startAltitudeM?: number | null;
  endAltitudeM?: number | null;
  highPointName?: string | null;
  highPointM?: number | null;
  destinationName?: string | null;
  destinationM?: number | null;
  routeType?: string | null;
  maxSleepingM?: number | null;
  guideRequired?: boolean | null;
  difficultyNote?: string | null;

  status?: "draft" | "published";
  verifiedAt?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;

  sections?: Partial<Record<TrekSectionKey, unknown>>;
  photos?: TrekPhotoInput[];
};

type Ok = { ok: true; value: TrekWriteInput };
type Err = { ok: false; errors: string[] };

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const optionalInt = (value: unknown, field: string, errors: string[]): number | null | undefined => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "number" && Number.isFinite(value) && Number.isInteger(value) && value >= 0) {
    return value;
  }
  errors.push(`${field} must be a non-negative integer`);
  return null;
};

const optionalString = (value: unknown, field: string, errors: string[]): string | null | undefined => {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "string") return value;
  errors.push(`${field} must be a string`);
  return null;
};

const SECTION_PARSERS = {
  route: parseRouteData,
  "getting-there": parseGettingThereData,
  accommodation: parseAccommodationData,
  safety: parseSafetyData,
  seasons: parseSeasonsData,
  costs: parseCostsData,
} as const;

export function validateTrekInput(raw: unknown): Ok | Err {
  const errors: string[] = [];
  if (!isObject(raw)) return { ok: false, errors: ["Input must be an object"] };

  const geoId = raw.geoId;
  if (typeof geoId !== "number" || !Number.isInteger(geoId) || geoId <= 0) {
    errors.push("geoId is required");
  }

  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name) errors.push("name is required");

  const slug = typeof raw.slug === "string" ? raw.slug.trim() : "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    errors.push("slug must be lowercase letters, numbers and single hyphens");
  }

  const durationDays = raw.durationDays;
  if (typeof durationDays !== "number" || !Number.isInteger(durationDays) || durationDays < 1) {
    errors.push("durationDays must be a positive integer");
  }

  const maxAltitudeM = raw.maxAltitudeM;
  if (typeof maxAltitudeM !== "number" || !Number.isInteger(maxAltitudeM) || maxAltitudeM < 1) {
    errors.push("maxAltitudeM must be a positive integer");
  }

  const difficulty = raw.difficulty;
  if (typeof difficulty !== "string" || !DIFFICULTIES.includes(difficulty as never)) {
    errors.push(`difficulty must be one of ${DIFFICULTIES.join(", ")}`);
  }

  const startPoint = typeof raw.startPoint === "string" ? raw.startPoint.trim() : "";
  const endPoint = typeof raw.endPoint === "string" ? raw.endPoint.trim() : "";
  if (!startPoint) errors.push("startPoint is required");
  if (!endPoint) errors.push("endPoint is required");

  const bestSeasons = Array.isArray(raw.bestSeasons)
    ? raw.bestSeasons.filter((season): season is string => typeof season === "string")
    : [];
  const requiredPermitSlugs = Array.isArray(raw.requiredPermitSlugs)
    ? raw.requiredPermitSlugs.filter((value): value is string => typeof value === "string")
    : [];

  let itinerary: unknown[] | null | undefined;
  if (raw.itinerary === undefined) itinerary = undefined;
  else if (raw.itinerary === null) itinerary = null;
  else if (!Array.isArray(raw.itinerary)) errors.push("itinerary must be an array or null");
  else {
    raw.itinerary.forEach((day, index) => {
      if (!isObject(day)) {
        errors.push(`itinerary[${index}] must be an object`);
        return;
      }
      if (typeof day.day !== "number") errors.push(`itinerary[${index}].day must be a number`);
      if (typeof day.title !== "string" || !day.title.trim()) {
        errors.push(`itinerary[${index}].title is required`);
      }
      if (typeof day.location !== "string" || !day.location.trim()) {
        errors.push(`itinerary[${index}].location is required`);
      }
    });
    itinerary = raw.itinerary;
  }

  const sections: Partial<Record<TrekSectionKey, unknown>> = {};
  if (raw.sections !== undefined) {
    if (!isObject(raw.sections)) {
      errors.push("sections must be an object keyed by section name");
    } else {
      for (const [key, value] of Object.entries(raw.sections)) {
        if (!TREK_SECTION_KEYS.includes(key as TrekSectionKey)) {
          errors.push(`Unknown section "${key}"`);
          continue;
        }
        if (value === null) continue;
        const parsed = SECTION_PARSERS[key as TrekSectionKey](value);
        if (!parsed) {
          errors.push(`sections.${key} does not match the expected shape`);
          continue;
        }
        sections[key as TrekSectionKey] = value;
      }
    }
  }

  let photos: TrekPhotoInput[] | undefined;
  if (raw.photos !== undefined) {
    if (!Array.isArray(raw.photos)) errors.push("photos must be an array");
    else {
      photos = raw.photos.map((photo, index) => {
        if (!isObject(photo) || typeof photo.url !== "string" || !photo.url.trim()) {
          errors.push(`photos[${index}].url is required`);
          return { url: "" };
        }
        return {
          url: photo.url,
          alt: typeof photo.alt === "string" ? photo.alt : null,
          sortOrder:
            typeof photo.sortOrder === "number" && Number.isInteger(photo.sortOrder)
              ? photo.sortOrder
              : index,
          isCover: photo.isCover === true || index === 0,
        };
      });
    }
  }

  if (errors.length > 0) return { ok: false, errors };

  const value: TrekWriteInput = {
    geoId: geoId as number,
    name,
    slug,
    description: optionalString(raw.description, "description", errors) ?? null,
    price: optionalInt(raw.price, "price", errors) ?? null,
    rating: typeof raw.rating === "number" ? raw.rating : null,

    durationDays: durationDays as number,
    difficulty: difficulty as TrekWriteInput["difficulty"],
    maxAltitudeM: maxAltitudeM as number,
    distanceKm: optionalInt(raw.distanceKm, "distanceKm", errors) ?? null,
    startPoint,
    endPoint,
    bestSeasons,
    accommodationType: optionalString(raw.accommodationType, "accommodationType", errors) ?? null,
    routeSummary: optionalString(raw.routeSummary, "routeSummary", errors) ?? null,
    requiredPermitSlugs,
    itinerary,

    startAltitudeM: optionalInt(raw.startAltitudeM, "startAltitudeM", errors),
    endAltitudeM: optionalInt(raw.endAltitudeM, "endAltitudeM", errors),
    highPointName: optionalString(raw.highPointName, "highPointName", errors),
    highPointM: optionalInt(raw.highPointM, "highPointM", errors),
    destinationName: optionalString(raw.destinationName, "destinationName", errors),
    destinationM: optionalInt(raw.destinationM, "destinationM", errors),
    routeType: optionalString(raw.routeType, "routeType", errors),
    maxSleepingM: optionalInt(raw.maxSleepingM, "maxSleepingM", errors),
    guideRequired: typeof raw.guideRequired === "boolean" ? raw.guideRequired : null,
    difficultyNote: optionalString(raw.difficultyNote, "difficultyNote", errors),

    status: raw.status === "draft" ? "draft" : "published",
    verifiedAt: optionalString(raw.verifiedAt, "verifiedAt", errors) ?? null,
    seoTitle: optionalString(raw.seoTitle, "seoTitle", errors) ?? null,
    seoDescription: optionalString(raw.seoDescription, "seoDescription", errors) ?? null,

    sections,
    photos,
  };

  return errors.length > 0 ? { ok: false, errors } : { ok: true, value };
}
