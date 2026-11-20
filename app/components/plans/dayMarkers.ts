import type { ItineraryDay } from "@/app/data/ebc-itinerary";

/**
 * Days can share a location (Lukla on day 1 and again on the last day). Two
 * markers at the same coordinates means the later one hides the earlier, so we
 * collapse them into one pin that lists every day at that spot: "1·12".
 */
export type LocationGroup = {
  lat: number;
  lng: number;
  days: number[];
};

export function groupDaysByLocation(
  days: Pick<ItineraryDay, "day" | "lat" | "lng">[]
): LocationGroup[] {
  const groups = new Map<string, LocationGroup>();

  for (const d of days) {
    // ~110 m precision: same village counts as the same place
    const key = `${d.lat.toFixed(3)},${d.lng.toFixed(3)}`;
    const existing = groups.get(key);
    if (existing) {
      if (!existing.days.includes(d.day)) existing.days.push(d.day);
    } else {
      groups.set(key, { lat: d.lat, lng: d.lng, days: [d.day] });
    }
  }

  return [...groups.values()].map((g) => ({ ...g, days: [...g.days].sort((a, b) => a - b) }));
}

/** Numbered pin; shows every day that shares this spot, active day highlighted. */
export function dayMarkerElement(labels: number[], isActive: boolean): HTMLDivElement {
  const el = document.createElement("div");
  el.textContent = labels.join("·");
  el.className = [
    "flex items-center justify-center rounded-full border-2 border-white shadow-md font-bold text-white select-none min-w-6 h-6 px-1.5",
    isActive
      ? "bg-sky-600 text-[11px] ring-2 ring-sky-300 scale-110"
      : "bg-slate-700 text-[10px]",
  ].join(" ");
  return el;
}

/**
 * A stop inside a day (food/stay/place) with its own coordinates is drawn as a
 * small dot, visually subordinate to the numbered day pin.
 */
export function blockMarkerElement(title: string, isActive: boolean, isFocused = false): HTMLDivElement {
  const el = document.createElement("div");
  el.title = title;
  el.className = [
    "rounded-full border-2 border-white shadow transition-transform",
    isFocused
      ? "bg-emerald-500 w-5 h-5 ring-4 ring-emerald-200 scale-110"
      : isActive
        ? "bg-amber-500 w-3.5 h-3.5 ring-2 ring-amber-200"
        : "bg-amber-400 w-3 h-3 opacity-90",
  ].join(" ");
  return el;
}

/** Every block that carries coordinates, grouped for drawing. */
export function blocksWithCoords(
  days: { blocks?: { id?: string; title?: string; address?: string; lat?: number; lng?: number }[] }[]
) {
  const out: { id?: string; title: string; address?: string; lat: number; lng: number }[] = [];
  for (const d of days) {
    for (const b of d.blocks ?? []) {
      if (typeof b?.lat === "number" && typeof b?.lng === "number") {
        out.push({ id: b.id, title: b.title ?? "Stop", address: b.address, lat: b.lat, lng: b.lng });
      }
    }
  }
  return out;
}

/** Popup content built from text nodes — never from an HTML string. */
export function popupContent(title: string, subtitle?: string): HTMLElement {
  const wrap = document.createElement("div");
  wrap.style.cssText = "font:600 12px system-ui,-apple-system,sans-serif;color:#0f172a;max-width:220px";
  const t = document.createElement("div");
  t.textContent = title;
  wrap.appendChild(t);
  if (subtitle) {
    const s = document.createElement("div");
    s.style.cssText = "font-weight:500;color:#475569;margin-top:2px";
    s.textContent = subtitle;
    wrap.appendChild(s);
  }
  return wrap;
}
