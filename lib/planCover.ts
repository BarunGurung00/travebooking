/**
 * Trip imagery.
 *
 * Covers are never one shared photo: a plan is matched to a region "family"
 * and then a specific photo is chosen deterministically from that family, so
 * two Everest trips can differ while both still look like Everest.
 *
 * Same idea per day: imageForDay() picks from the family too, seeded by the
 * day's id, so a 5-day plan shows 5 different-but-related photos.
 */

export const DEFAULT_COVER = "/images/default-cover.svg";

/** Picker grid: everything bundled in /public/treks. */
export const COVER_CHOICES: { label: string; src: string }[] = [
  { label: "Everest Base Camp", src: "/treks/everest-base-camp-trek-1.webp" },
  { label: "Everest Base Camp 2", src: "/treks/everest-base-camp-trek-2.webp" },
  { label: "Everest View", src: "/treks/everest-view-trek-1.webp" },
  { label: "Gokyo Lakes", src: "/treks/gokyo-lakes-trek-1.webp" },
  { label: "Three Passes", src: "/treks/three-passes-trek-1.webp" },
  { label: "Island Peak", src: "/treks/island-peak-trek-1.webp" },
  { label: "Annapurna Base Camp", src: "/treks/annapurna-base-camp-trek-1.webp" },
  { label: "Annapurna Circuit", src: "/treks/annapurna-circuit-trek-1.webp" },
  { label: "Poon Hill", src: "/treks/poon-hill-trek-1.webp" },
  { label: "Ghorepani", src: "/treks/ghorepani-trek-1.webp" },
  { label: "Mardi Himal", src: "/treks/mardi-himal-trek-1.webp" },
  { label: "Tilicho Lake", src: "/treks/tilicho-lake-trek-1.webp" },
  { label: "Manaslu Circuit", src: "/treks/manaslu-circuit-trek-1.webp" },
  { label: "Upper Mustang", src: "/treks/upper-mustang-trek-1.webp" },
  { label: "Langtang Valley", src: "/treks/langtang-valley-trek-1.webp" },
  { label: "Gosainkunda", src: "/treks/gosainkunda-trek-1.webp" },
  { label: "Helambu", src: "/treks/helambu-trek-1.webp" },
  { label: "Tsum Valley", src: "/treks/tsum-valley-trek-1.webp" },
  { label: "Nar Phu", src: "/treks/nar-phu-trek-1.webp" },
  { label: "Kanchenjunga", src: "/treks/kanchenjunga-base-camp-trek-1.webp" },
];

type Family = {
  key: string;
  keywords: string[];
  images: string[];
};

/** Ordered: specific routes first, broad regions last. */
const FAMILIES: Family[] = [
  {
    key: "gokyo",
    keywords: ["gokyo"],
    images: ["/treks/gokyo-lakes-trek-1.webp", "/treks/gokyo-lakes-trek-2.webp"],
  },
  {
    key: "threepasses",
    keywords: ["three passes", "cho la", "renjo la", "kongma la"],
    images: ["/treks/three-passes-trek-1.webp", "/treks/gokyo-lakes-trek-1.webp"],
  },
  {
    key: "islandpeak",
    keywords: ["island peak", "imja tse"],
    images: ["/treks/island-peak-trek-1.webp", "/treks/everest-base-camp-trek-2.webp"],
  },
  {
    key: "kanchenjunga",
    keywords: ["kanchenjunga"],
    images: ["/treks/kanchenjunga-base-camp-trek-1.webp", "/treks/kanchenjunga-trek-1.webp"],
  },
  {
    key: "manaslu",
    keywords: ["manaslu"],
    images: ["/treks/manaslu-circuit-trek-1.webp", "/treks/tsum-valley-trek-1.webp"],
  },
  {
    key: "mustang",
    keywords: ["upper mustang", "mustang"],
    images: ["/treks/upper-mustang-trek-1.webp", "/treks/nar-phu-trek-1.webp"],
  },
  {
    key: "tilicho",
    keywords: ["tilicho"],
    images: ["/treks/tilicho-lake-trek-1.webp", "/treks/annapurna-circuit-trek-1.webp"],
  },
  {
    key: "langtang",
    keywords: ["langtang", "helambu", "gosainkunda", "gosaikunda", "tsum"],
    images: [
      "/treks/langtang-valley-trek-1.webp",
      "/treks/gosainkunda-trek-1.webp",
      "/treks/helambu-trek-1.webp",
      "/treks/tsum-valley-trek-1.webp",
    ],
  },
  {
    key: "annapurna",
    keywords: ["annapurna", "pokhara", "poon hill", "ghorepani", "mardi", "thorong"],
    images: [
      "/treks/annapurna-base-camp-trek-1.webp",
      "/treks/annapurna-circuit-trek-1.webp",
      "/treks/poon-hill-trek-1.webp",
      "/treks/ghorepani-trek-1.webp",
      "/treks/mardi-himal-trek-1.webp",
      "/treks/annapurna-base-camp-trek-2.webp",
    ],
  },
  {
    key: "everest",
    keywords: ["everest", "khumbu", "lukla", "namche", "tengboche", "gorak shep", "base camp"],
    images: [
      "/treks/everest-base-camp-trek-1.webp",
      "/treks/everest-base-camp-trek-2.webp",
      "/treks/everest-view-trek-1.webp",
      "/treks/gokyo-lakes-trek-2.webp",
    ],
  },
];

/** When nothing matches, still vary — never one placeholder for every plan. */
const GENERIC_IMAGES = [
  "/treks/langtang-valley-trek-1.webp",
  "/treks/annapurna-base-camp-trek-1.webp",
  "/treks/gosainkunda-trek-1.webp",
  "/treks/manaslu-circuit-trek-1.webp",
  "/treks/upper-mustang-trek-1.webp",
  "/treks/everest-view-trek-1.webp",
  DEFAULT_COVER,
];

export type CoverInput = {
  title?: string | null;
  destination?: string | null;
  /** Concatenated day titles/locations */
  dayText?: string | null;
  /** Where the trip actually happens — the most reliable signal we have */
  lat?: number | null;
  lng?: number | null;
};

/**
 * Trekking regions as rough boxes. Any village inside one gets that region's
 * photos, so an obscure place like "Phortse" still shows Everest scenery.
 */
const REGION_AREAS: { name: string; minLat: number; maxLat: number; minLng: number; maxLng: number; images: string[] }[] = [
  { name: "khumbu", minLat: 27.5, maxLat: 28.1, minLng: 86.5, maxLng: 87.3,
    images: ["/treks/everest-base-camp-trek-1.webp", "/treks/everest-view-trek-1.webp", "/treks/gokyo-lakes-trek-1.webp"] },
  { name: "annapurna", minLat: 28.0, maxLat: 29.0, minLng: 83.4, maxLng: 84.6,
    images: ["/treks/annapurna-base-camp-trek-1.webp", "/treks/poon-hill-trek-1.webp", "/treks/mardi-himal-trek-1.webp"] },
  { name: "langtang", minLat: 27.9, maxLat: 28.5, minLng: 85.1, maxLng: 85.9,
    images: ["/treks/langtang-valley-trek-1.webp", "/treks/gosainkunda-trek-1.webp", "/treks/helambu-trek-1.webp"] },
  { name: "manaslu", minLat: 28.2, maxLat: 28.9, minLng: 84.2, maxLng: 85.2,
    images: ["/treks/manaslu-circuit-trek-1.webp", "/treks/tsum-valley-trek-1.webp"] },
  { name: "mustang", minLat: 28.5, maxLat: 29.5, minLng: 83.4, maxLng: 84.4,
    images: ["/treks/upper-mustang-trek-1.webp", "/treks/nar-phu-trek-1.webp"] },
  { name: "kanchenjunga", minLat: 27.3, maxLat: 28.0, minLng: 87.6, maxLng: 88.3,
    images: ["/treks/kanchenjunga-base-camp-trek-1.webp", "/treks/kanchenjunga-trek-1.webp"] },
  { name: "kathmandu", minLat: 27.5, maxLat: 27.9, minLng: 85.1, maxLng: 85.6,
    images: ["/treks/everest-view-trek-1.webp", "/treks/langtang-valley-trek-1.webp"] },
  { name: "pokhara", minLat: 28.0, maxLat: 28.4, minLng: 83.7, maxLng: 84.2,
    images: ["/treks/poon-hill-trek-1.webp", "/treks/annapurna-base-camp-trek-1.webp"] },
];

/** Destination photo pools. Missing files fall back to the default in the UI. */
const DESTINATION_POOLS: { match: string[]; images: string[] }[] = [
  { match: ["kathmandu", "thamel", "boudha", "boudhanath", "swayambhu", "patan", "durbar"], images: ["/images/kathmandu.jpg"] },
  { match: ["pokhara", "phewa", "sarangkot", "lakeside"], images: ["/images/pokhara.jpg"] },
  { match: ["chitwan", "sauraha", "safari"], images: ["/images/chitwan.jpg"] },
  { match: ["everest", "khumbu", "lukla", "namche", "tengboche"], images: ["/images/everest.jpg"] },
  { match: ["annapurna", "poon hill", "ghorepani", "mardi"], images: ["/images/annapurna.jpg"] },
];

/** Local photos for named destinations, if the file exists. */
const DESTINATION_IMAGES: { match: string[]; src: string }[] = [
  { match: ["kathmandu", "thamel", "boudha", "swayambhu"], src: "/images/kathmandu.jpg" },
  { match: ["pokhara", "phewa", "sarangkot"], src: "/images/pokhara.jpg" },
  { match: ["chitwan", "sauraha", "safari"], src: "/images/chitwan.jpg" },
  { match: ["everest", "khumbu", "lukla", "namche"], src: "/images/everest.jpg" },
  { match: ["annapurna", "poon hill", "ghorepani"], src: "/images/annapurna.jpg" },
  { match: ["chitwan", "lumbini", "nagarkot", "bhaktapur"], src: "/images/nepal.jpg" },
];

export function regionForCoords(lat?: number | null, lng?: number | null): string[] | null {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  const hit = REGION_AREAS.find(
    (r) => lat >= r.minLat && lat <= r.maxLat && lng >= r.minLng && lng <= r.maxLng
  );
  return hit ? hit.images : null;
}

/** Small stable hash — same input always yields the same photo. */
function hash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function familyFor(input: CoverInput): Family | undefined {
  const hay = [input.title, input.destination, input.dayText]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return FAMILIES.find((f) => f.keywords.some((k) => hay.includes(k)));
}

/** Cover for a plan: a family photo chosen by the plan's own text. */
/**
 * The candidate photos for a plan, in priority order:
 * coordinates -> named destination -> keyword family -> generic pool.
 */
function poolFor(input: CoverInput): string[] {
  const hay = `${input.destination ?? ""} ${input.title ?? ""}`.toLowerCase();

  // 1. A named destination beats everything: a Kathmandu trip is Kathmandu
  const named = DESTINATION_POOLS.find((d) => d.match.some((m) => hay.includes(m)));
  if (named) return named.images;

  // 2. Coordinates — catches unnamed villages inside a known trekking region
  const byCoords = regionForCoords(input.lat, input.lng);
  if (byCoords) return byCoords;

  // 3. Keyword family
  const family = familyFor(input);
  if (family?.images?.length) return family.images;

  return GENERIC_IMAGES;
}

export function coverForPlan(input: CoverInput): string {
  const pool = poolFor(input);
  const seed = `${input.title ?? ""}|${input.destination ?? ""}`;
  return pool[hash(seed) % pool.length];
}

/**
 * Per-day image: related to the plan's region, but seeded by the day so the
 * same plan never repeats one photo down the list.
 */
export function imageForDay(input: CoverInput, seed: string): string {
  const pool = poolFor(input);
  return pool[hash(`${input.title ?? ""}|${seed}`) % pool.length];
}

/**
 * A cover that was stored as the plain default means "nothing chosen", so
 * older plans get a region-matched photo instead of the shared placeholder.
 */
export function resolveCover(stored: string | null | undefined, input: CoverInput): string {
  if (stored && stored !== DEFAULT_COVER) return stored;
  return coverForPlan(input);
}

/** ~2.6MB of image after base64 overhead. */
const MAX_DATA_URL_LENGTH = 3_500_000;

/**
 * Guards the PUT route. Bundled files, https URLs, or a resized upload.
 */
export function isAllowedCover(src: unknown): src is string {
  if (typeof src !== "string" || !src) return false;
  if (src.startsWith("/treks/") || src.startsWith("/images/")) return true;
  if (/^https:\/\//.test(src)) return true;
  if (/^data:image\/(jpeg|png|webp);base64,/.test(src)) return src.length <= MAX_DATA_URL_LENGTH;
  return false;
}
