"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import TrekCard from "@/app/components/treks/TrekCard";
import TrekFilterBar, { type FilterState } from "@/app/components/treks/TrekFilterBar";
import {
  DURATION_BUCKETS,
  DIFFICULTY_ORDER,
  SORT_OPTIONS,
} from "@/app/components/treks/constants";
import { Mountain } from "lucide-react";

type Trek = {
  poiId: number;
  geoId: number;
  slug: string;
  name: string;
  rating: number | null;
  trekDetail: {
    durationDays: number;
    difficulty: string;
    maxAltitudeM: number;
    accommodationType: string | null;
    requiredPermitSlugs: unknown;
  } | null;
};

type Props = {
  treks: Trek[];
  regions: Array<{ geoId: number; name: string; slug: string }>;
};

export default function TreksGrid({ treks, regions }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<FilterState>({
    region: searchParams.get("region") || "",
    duration: searchParams.get("duration") || "",
    difficulty: searchParams.get("difficulty") || "",
    season: "",
    search: searchParams.get("q") || "",
  });
  const [sort, setSort] = useState<string>(searchParams.get("sort") || "popular");

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.region) params.set("region", filters.region);
    if (filters.duration) params.set("duration", filters.duration);
    if (filters.difficulty) params.set("difficulty", filters.difficulty);
    if (filters.search) params.set("q", filters.search);
    if (sort !== "popular") params.set("sort", sort);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }, [filters, sort, pathname, router]);

  const regionNameMap = useMemo(() => {
    const m: Record<number, string> = {};
    regions.forEach((r) => (m[r.geoId] = r.name));
    return m;
  }, [regions]);

  const filtered = useMemo(() => {
    let result = treks.filter((t) => {
      if (!t.trekDetail) return false;
      if (filters.region && t.geoId.toString() !== filters.region) return false;

      if (filters.duration) {
        const bucket = DURATION_BUCKETS.find((b) => b.key === filters.duration);
        if (bucket) {
          const d = t.trekDetail.durationDays;
          if (d < bucket.min || d > bucket.max) return false;
        }
      }

      if (filters.difficulty && t.trekDetail.difficulty !== filters.difficulty) return false;

      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (!t.name.toLowerCase().includes(q) && !t.slug.toLowerCase().includes(q))
          return false;
      }

      return true;
    });

    result = [...result].sort((a, b) => {
      const da = a.trekDetail!;
      const db = b.trekDetail!;
      switch (sort) {
        case "price-asc":
        case "price-desc":
          return 0;
        case "duration-asc":
          return da.durationDays - db.durationDays;
        case "duration-desc":
          return db.durationDays - da.durationDays;
        case "difficulty-asc":
          return (DIFFICULTY_ORDER[da.difficulty] ?? 0) - (DIFFICULTY_ORDER[db.difficulty] ?? 0);
        case "altitude-desc":
          return db.maxAltitudeM - da.maxAltitudeM;
        case "popular":
        default:
          return (b.rating ?? 0) - (a.rating ?? 0);
      }
    });

    return result;
  }, [treks, filters, sort]);

  return (
    <>
      <TrekFilterBar
        filters={filters}
        onChange={setFilters}
        regions={regions.map((r) => ({ geoId: r.geoId, name: r.name }))}
      />

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            All Treks{" "}
            <span className="text-slate-400 font-bold text-base">({filtered.length})</span>
          </h2>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 focus:outline-none focus:border-sky-500"
          >
            {SORT_OPTIONS.filter((o) => !o.key.startsWith("price")).map((o) => (
              <option key={o.key} value={o.key}>
                Sort: {o.label}
              </option>
            ))}
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-200">
            <Mountain className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-extrabold text-slate-900">No treks match these filters</h3>
            <p className="mt-1 text-sm text-slate-500">Try removing or widening a filter.</p>
            <button
              onClick={() =>
                setFilters({ region: "", duration: "", difficulty: "", season: "", search: "" })
              }
              className="mt-4 px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-bold hover:bg-sky-700 transition"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((t) => (
              <TrekCard key={t.poiId} poi={t} regionName={regionNameMap[t.geoId] ?? ""} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}