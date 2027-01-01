/**
 * Canonical trek regions. The DB (`TrekDetail.region`) stores ONLY the slug;
 * labels and subtitles are presentation and live here so they can change
 * without a data migration and never drift between pages.
 *
 * URL pattern: /Treks?region=<slug> — keep the slug short and stable.
 */
export type Region = {
  slug: string;
  name: string;
  subtitle: string;
};

export const REGIONS: Region[] = [
  { slug: "everest", name: "Everest", subtitle: "Khumbu, Gokyo & Solu" },
  { slug: "annapurna", name: "Annapurna", subtitle: "Circuit, Sanctuary, Mardi & Nar Phu" },
  { slug: "langtang", name: "Langtang", subtitle: "Langtang Valley, Gosainkunda & Helambu" },
  { slug: "manaslu", name: "Manaslu", subtitle: "Manaslu Circuit & Tsum Valley" },
  { slug: "mustang", name: "Mustang", subtitle: "Upper & Lower Mustang" },
  {
    slug: "eastern-himalayas",
    name: "Eastern Himalayas",
    subtitle: "Kanchenjunga & Makalu",
  },
  {
    slug: "western-himalayas",
    name: "Western Himalayas",
    subtitle: "Dhaulagiri, Dolpo, Rara & Humla",
  },
];

const REGION_ORDER = new Map(REGIONS.map((region, index) => [region.slug, index]));

export function getRegion(slug: string | null | undefined): Region {
  const found = REGIONS.find((region) => region.slug === slug);
  if (found) return found;
  return {
    slug: slug ?? "",
    name: slug ? slug.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()) : "Other treks",
    subtitle: "",
  };
}

/** Canonical display order for a region slug (unknown slugs sort last). */
export function regionOrder(slug: string | null | undefined): number {
  return REGION_ORDER.get(slug ?? "") ?? REGIONS.length;
}
