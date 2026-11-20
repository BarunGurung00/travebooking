export type BlockType = "note" | "food" | "stay" | "transport" | "place";

export type TransportMode = "plane" | "bus" | "car" | "bike";

export type Block = {
  id: string;
  type: BlockType;
  title: string;
  desc?: string;
  from?: string;
  to?: string;
  address?: string;
  mode?: TransportMode;
  time?: string;
  lat?: number;
  lng?: number;
  /** Optional photo URL (Wikimedia etc.) used by the chat, view and edit cards */
  image?: string;
};

export type ItineraryDay = {
  id: string;
  day: number;
  /** "2026-11-09" — single source of truth for this day's date */
  dateISO: string;
  title: string;
  desc: string;
  /** Optional time-of-day label, e.g. "Rest" or "8:00 AM" (AI supplies this) */
  time?: string;
  location: string;
  lat: number;
  lng: number;
  elevation: string;
  blocks: Block[];
  /** Optional photo for the whole day (shown on day cards everywhere) */
  image?: string;
  isDeleted?: boolean;
};

/** "Nov 9" — parsed as local midnight so the day never shifts by timezone */
export function formatDayDate(dateISO: string): string {
  if (!dateISO) return "";
  const d = new Date(`${dateISO}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateISO;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** Returns dateISO shifted by `n` days */
export function addDays(dateISO: string, n: number): string {
  const d = new Date(`${dateISO}T00:00:00`);
  d.setDate(d.getDate() + n);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export const EBC_ITINERARY: ItineraryDay[] = [
  { id: "ebc-1", day: 1, dateISO: "2026-11-09", title: "Arrival in Kathmandu", location: "Kathmandu", desc: "Arrive at Tribhuvan International Airport. Rest and prepare for the trek.", lat: 27.7172, lng: 85.3240, elevation: "1,400m", blocks: [] },
  { id: "ebc-2", day: 2, dateISO: "2026-11-10", title: "Fly to Lukla & Trek to Phakding", location: "Lukla", desc: "Scenic flight to Lukla, then a gentle descent to Phakding along the Dudh Koshi.", lat: 27.6875, lng: 86.7297, elevation: "2,610m", blocks: [] },
  { id: "ebc-3", day: 3, dateISO: "2026-11-11", title: "Trek to Namche Bazaar", location: "Namche Bazaar", desc: "Cross the Hillary Suspension Bridge and climb to the Sherpa capital.", lat: 27.8069, lng: 86.7140, elevation: "3,440m", blocks: [] },
  { id: "ebc-4", day: 4, dateISO: "2026-11-12", title: "Acclimatization in Namche", location: "Namche Bazaar", desc: "Hike to Everest View Hotel for your first glimpse of Everest.", lat: 27.8069, lng: 86.7140, elevation: "3,440m", blocks: [] },
  { id: "ebc-5", day: 5, dateISO: "2026-11-13", title: "Trek to Tengboche", location: "Tengboche", desc: "Walk through rhododendron forests to the famous Tengboche Monastery.", lat: 27.8366, lng: 86.7645, elevation: "3,860m", blocks: [] },
];
