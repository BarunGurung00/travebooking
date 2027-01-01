/**
 * Shapes and parsers for the DB-backed trek sections.
 *
 * Section headings are hardcoded in the UI; every fact comes from a
 * `TrekSection` row. A missing or malformed record means the section is simply
 * not rendered — never filled with invented copy.
 */

export type TrekSectionLink = { id: string; label: string };

export type TrekSectionRecord = {
  key: string;
  data: unknown;
  verifiedAt?: string | null;
  isDemo?: boolean;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const readString = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim().length > 0 ? value : undefined;

const readNumber = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const readArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

// ─── Route ────────────────────────────────────────────────────────────────

export type RouteProfilePoint = {
  day: number;
  label: string;
  sleepM: number;
  maxM?: number;
  acclim?: boolean;
};

export type RouteData = {
  startName?: string;
  startElevationM?: number;
  highPointName?: string;
  highPointM?: number;
  destinationName?: string;
  destinationM?: number;
  endName?: string;
  endElevationM?: number;
  distanceKm?: number;
  routeType?: string;
  profile: RouteProfilePoint[];
};

export function parseRouteData(raw: unknown): RouteData | null {
  if (!isObject(raw)) return null;

  const profile = readArray(raw.profile)
    .map((point): RouteProfilePoint | null => {
      if (!isObject(point)) return null;
      const day = readNumber(point.day);
      const label = readString(point.label);
      const sleepM = readNumber(point.sleepM);
      if (day === undefined || !label || sleepM === undefined) return null;
      return {
        day,
        label,
        sleepM,
        maxM: readNumber(point.maxM),
        acclim: point.acclim === true,
      };
    })
    .filter((point): point is RouteProfilePoint => point !== null)
    .sort((a, b) => a.day - b.day);

  const data: RouteData = {
    startName: readString(raw.startName),
    startElevationM: readNumber(raw.startElevationM),
    highPointName: readString(raw.highPointName),
    highPointM: readNumber(raw.highPointM),
    destinationName: readString(raw.destinationName),
    destinationM: readNumber(raw.destinationM),
    endName: readString(raw.endName),
    endElevationM: readNumber(raw.endElevationM),
    distanceKm: readNumber(raw.distanceKm),
    routeType: readString(raw.routeType),
    profile,
  };

  if (!data.startName && profile.length === 0) return null;
  return data;
}

// ─── Getting there ────────────────────────────────────────────────────────

export type GettingThereOption = { label: string; cost?: string };
export type GettingThereLeg = {
  label?: string;
  meta?: string;
  title?: string;
  summary?: string;
  options: GettingThereOption[];
};
export type GettingThereData = {
  inbound?: GettingThereLeg;
  outbound?: GettingThereLeg;
  buffer?: { days?: number; title?: string; reasons: string[]; tip?: string };
};

function parseLeg(raw: unknown): GettingThereLeg | undefined {
  if (!isObject(raw)) return undefined;
  const options = readArray(raw.options)
    .map((option): GettingThereOption | null => {
      if (!isObject(option)) return null;
      const label = readString(option.label);
      if (!label) return null;
      return { label, cost: readString(option.cost) };
    })
    .filter((option): option is GettingThereOption => option !== null);

  const leg: GettingThereLeg = {
    label: readString(raw.label),
    meta: readString(raw.meta),
    title: readString(raw.title),
    summary: readString(raw.summary),
    options,
  };
  return leg.title || leg.summary ? leg : undefined;
}

export function parseGettingThereData(raw: unknown): GettingThereData | null {
  if (!isObject(raw)) return null;
  const bufferRaw = raw.buffer;
  const data: GettingThereData = {
    inbound: parseLeg(raw.inbound),
    outbound: parseLeg(raw.outbound),
    buffer: isObject(bufferRaw)
      ? {
          days: readNumber(bufferRaw.days),
          title: readString(bufferRaw.title),
          reasons: readArray(bufferRaw.reasons).filter((r): r is string => typeof r === "string"),
          tip: readString(bufferRaw.tip),
        }
      : undefined,
  };
  return data.inbound || data.outbound || data.buffer ? data : null;
}

// ─── Accommodation / food / connectivity ──────────────────────────────────

export type AccommodationItem = { icon?: string; label: string; text: string };
export type AccommodationData = { stayType?: string; items: AccommodationItem[] };

export function parseAccommodationData(raw: unknown): AccommodationData | null {
  if (!isObject(raw)) return null;
  const items = readArray(raw.items)
    .map((item): AccommodationItem | null => {
      if (!isObject(item)) return null;
      const label = readString(item.label);
      const text = readString(item.text);
      if (!label || !text) return null;
      return { icon: readString(item.icon), label, text };
    })
    .filter((item): item is AccommodationItem => item !== null);

  if (items.length === 0) return null;
  return { stayType: readString(raw.stayType), items };
}

// ─── Seasons / best time ─────────────────────────────────────────────────

export type SeasonEntry = {
  name: string;
  months?: string;
  rating?: string;
  temperatures?: string;
  visibility?: string;
  crowds?: string;
  flightNotes?: string;
  notes?: string;
};

export type SeasonsData = { summary?: string; seasons: SeasonEntry[] };

export function parseSeasonsData(raw: unknown): SeasonsData | null {
  if (!isObject(raw)) return null;
  const seasons = readArray(raw.seasons)
    .map((entry): SeasonEntry | null => {
      if (!isObject(entry)) return null;
      const name = readString(entry.name);
      if (!name) return null;
      return {
        name,
        months: readString(entry.months),
        rating: readString(entry.rating),
        temperatures: readString(entry.temperatures),
        visibility: readString(entry.visibility),
        crowds: readString(entry.crowds),
        flightNotes: readString(entry.flightNotes),
        notes: readString(entry.notes),
      };
    })
    .filter((entry): entry is SeasonEntry => entry !== null);

  if (seasons.length === 0) return null;
  return { summary: readString(raw.summary), seasons };
}

// ─── Costs / inclusions ──────────────────────────────────────────────────

export type CostsData = { included: string[]; excluded: string[]; note?: string };

export function parseCostsData(raw: unknown): CostsData | null {
  if (!isObject(raw)) return null;
  const included = readArray(raw.included).filter((item): item is string => typeof item === "string");
  const excluded = readArray(raw.excluded).filter((item): item is string => typeof item === "string");
  if (included.length === 0 && excluded.length === 0) return null;
  return { included, excluded, note: readString(raw.note) };
}

// ─── Safety / insurance / emergency ───────────────────────────────────────

export type SafetyBlock = { headline?: string; points: string[] };
export type SafetyData = { insurance?: SafetyBlock; emergency?: SafetyBlock };

function parseSafetyBlock(raw: unknown): SafetyBlock | undefined {
  if (!isObject(raw)) return undefined;
  const points = readArray(raw.points).filter((p): p is string => typeof p === "string");
  const headline = readString(raw.headline);
  return headline || points.length > 0 ? { headline, points } : undefined;
}

export function parseSafetyData(raw: unknown): SafetyData | null {
  if (!isObject(raw)) return null;
  const data: SafetyData = {
    insurance: parseSafetyBlock(raw.insurance),
    emergency: parseSafetyBlock(raw.emergency),
  };
  return data.insurance || data.emergency ? data : null;
}

// ─── Section ordering ─────────────────────────────────────────────────────

/**
 * Section ids present on the page, in reading order. Optional sections only
 * appear when a record exists, so the TOC can never point at a dead anchor.
 */
export function buildTrekSectionLinks(): TrekSectionLink[] {
  return [
    { id: "overview", label: "Overview" },
    { id: "route", label: "Route & Elevation" },
    { id: "seasons", label: "Best Time & Weather" },
    { id: "itinerary", label: "Day-by-Day" },
    { id: "getting-there", label: "Arrival & Departure" },
    { id: "costs", label: "Costs & Budget" },
    { id: "training", label: "Difficulty & Training" },
    { id: "packing", label: "Packing & Gear" },
    { id: "accommodation", label: "Accommodation" },
    { id: "safety", label: "Safety & Insurance" },
    { id: "faqs", label: "Logistics & FAQs" },
  ];
}

export function scrollToTrekSection(id: string) {
  const element = document.getElementById(id);
  if (!element) return;
  const y = element.getBoundingClientRect().top + window.scrollY - 96;
  window.scrollTo({ top: y, behavior: "smooth" });
}
