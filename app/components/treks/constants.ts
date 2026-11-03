export const DIFFICULTY_COLORS: Record<string, string> = {
  Easy: "bg-green-100 text-green-800 border-green-200",
  Moderate: "bg-sky-100 text-sky-800 border-sky-200",
  Challenging: "bg-orange-100 text-orange-800 border-orange-200",
  Strenuous: "bg-red-100 text-red-800 border-red-200",
};

export const DIFFICULTY_OPTIONS = ["Easy", "Moderate", "Challenging", "Strenuous"];

export const DURATION_BUCKETS = [
  { key: "1-5", label: "1–5 days", min: 1, max: 5 },
  { key: "6-10", label: "6–10 days", min: 6, max: 10 },
  { key: "11-15", label: "11–15 days", min: 11, max: 15 },
  { key: "16+", label: "16+ days", min: 16, max: 999 },
] as const;

export const SEASON_OPTIONS = [
  { key: "spring", label: "Spring (Mar–May)" },
  { key: "autumn", label: "Autumn (Sep–Nov)" },
  { key: "winter", label: "Winter (Dec–Feb)" },
];

export const SORT_OPTIONS = [
  { key: "popular", label: "Popular" },
  { key: "price-asc", label: "Price: Low to High" },
  { key: "price-desc", label: "Price: High to Low" },
  { key: "duration-asc", label: "Duration: Short to Long" },
  { key: "duration-desc", label: "Duration: Long to Short" },
  { key: "difficulty-asc", label: "Difficulty: Easy → Strenuous" },
  { key: "altitude-desc", label: "Altitude: High to Low" },
] as const;

export const DIFFICULTY_ORDER: Record<string, number> = {
  Easy: 1,
  Moderate: 2,
  Challenging: 3,
  Strenuous: 4,
};

export function difficultyColor(difficulty: string): string {
  return DIFFICULTY_COLORS[difficulty] ?? "bg-slate-100 text-slate-800 border-slate-200";
}