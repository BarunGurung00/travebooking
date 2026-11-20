/**
 * Place search for itinerary editing.
 *
 * Mapbox has the city/POI layer but genuinely lacks Nepal's trail places
 * ("lukla" resolves to a village in Australia, "tengboche" is absent), while
 * Wikipedia has exactly those by name. So both are queried in parallel and
 * merged, with exact name matches first.
 */

export type Suggestion = {
  id: string;
  name: string;
  label: string;
  lat: number;
  lng: number;
  kind: "place" | "poi" | "wiki";
};

/** Roughly Nepal's extent — filters out unrelated pages. */
const NEPAL_BBOX = { minLat: 26.3, maxLat: 30.5, minLng: 80.0, maxLng: 88.3 };

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

const DEFAULT_PROXIMITY = "85.3240,27.7172"; // Kathmandu

export async function queryMapbox(text: string, types?: string, proximity = DEFAULT_PROXIMITY): Promise<Suggestion[]> {
  const url =
    `https://api.mapbox.com/search/searchbox/v1/forward?q=${encodeURIComponent(text)}` +
    `&access_token=${TOKEN}&country=np&language=en&limit=8` +
    `&proximity=${proximity}` +
    (types ? `&types=${types}` : "");

  const res = await fetch(url);
  const data = await res.json();
  const features = Array.isArray(data?.features) ? data.features : [];

  return features
    .map((f: any): Suggestion => {
      const name: string = f?.properties?.name ?? "";
      const rest: string = f?.properties?.place_formatted ?? "";
      const trimmedRest = rest === "Nepal" ? "" : rest;
      return {
        id: f?.id ?? `${name}-${Math.random()}`,
        name,
        label: trimmedRest && !trimmedRest.startsWith(name) ? `${name}, ${trimmedRest}` : name || trimmedRest,
        lng: f?.geometry?.coordinates?.[0],
        lat: f?.geometry?.coordinates?.[1],
        kind: f?.properties?.feature_type === "poi" ? "poi" : "place",
      };
    })
    .filter((s: Suggestion) => s.label && typeof s.lat === "number" && typeof s.lng === "number");
}

export async function queryWikipedia(text: string): Promise<Suggestion[]> {
  try {
    const url =
      `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(text)}&gsrlimit=8&gsrwhat=text` +
      `&prop=coordinates|description&format=json&origin=*`;
    const res = await fetch(url);
    const data = await res.json();
    const pages = Object.values(data?.query?.pages ?? {}) as any[];

    return pages
      .map((p): Suggestion => {
        const c = p?.coordinates?.[0];
        return {
          id: `wiki-${p?.pageid}`,
          name: String(p?.title ?? ""),
          label: p?.description ? `${p.title} — ${p.description}` : String(p?.title ?? ""),
          lat: c?.lat,
          lng: c?.lon,
          kind: "wiki",
        };
      })
      .filter(
        (s) =>
          s.name &&
          s.name.toLowerCase().includes(text.trim().toLowerCase()) &&
          typeof s.lat === "number" &&
          typeof s.lng === "number" &&
          s.lat >= NEPAL_BBOX.minLat &&
          s.lat <= NEPAL_BBOX.maxLat &&
          s.lng >= NEPAL_BBOX.minLng &&
          s.lng <= NEPAL_BBOX.maxLng
      );
  } catch {
    return [];
  }
}

/**
 * Merged search: Wikipedia exact names first, then Mapbox.
 * `proximity` biases Mapbox toward where the plan already is.
 */
export async function searchPlaces(text: string, proximity?: string): Promise<Suggestion[]> {
  const needle = text.trim().toLowerCase();
  if (needle.length < 3) return [];
  const rank = (s: Suggestion) => (s.name.toLowerCase().startsWith(needle) ? 0 : 1);

  const [wiki, mapboxPlaces] = await Promise.all([
    queryWikipedia(text),
    queryMapbox(text, "place,locality,neighborhood", proximity),
  ]);

  const wikiRanked = [...wiki].sort((a, b) => rank(a) - rank(b)).slice(0, 4);

  let mapboxResults = mapboxPlaces.filter((s) => s.name.toLowerCase().startsWith(needle));
  if (mapboxResults.length === 0) {
    mapboxResults = await queryMapbox(text, undefined, proximity);
  }

  const seen = new Set(wikiRanked.map((s) => s.name.toLowerCase()));
  const merged = [...wikiRanked, ...mapboxResults.filter((s) => !seen.has(s.name.toLowerCase()))];

  if (merged.length > 0) return merged.slice(0, 8);
  return (await queryMapbox(`${text} nepal`, undefined, proximity)).slice(0, 8);
}

/** Reverse geocode for a dropped pin. */
export async function reverseGeocode(lng: number, lat: number): Promise<string> {
  try {
    const res = await fetch(
      `https://api.mapbox.com/search/geocode/v6/reverse?longitude=${lng}&latitude=${lat}&access_token=${TOKEN}&language=en&limit=1`
    );
    const data = await res.json();
    const f = data?.features?.[0];
    return f?.properties?.name || f?.properties?.place_formatted || "Dropped pin";
  } catch {
    return "Dropped pin";
  }
}
