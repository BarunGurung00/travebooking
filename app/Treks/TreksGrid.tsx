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
import { Mountain, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useCallback } from "react";
import { getRegion } from "@/lib/regions";

type Trek = {
  poiId: number;
  geoId: number;
  slug: string;
  name: string;
  rating: number | null;
  photos?: { url: string }[];
  trekDetail: {
    durationDays: number;
    difficulty: string;
    maxAltitudeM: number;
    accommodationType: string | null;
    bestSeasons?: unknown;
    requiredPermitSlugs: unknown;
    region?: string | null;
  } | null;
};

type CollectionKey = "all" | "short" | "teahouse" | "high" | "spring" | "low";

const COLLECTIONS: { key: CollectionKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "short", label: "Short hikes" },
  { key: "teahouse", label: "Teahouse treks" },
  { key: "high", label: "High passes" },
  { key: "spring", label: "Best in spring" },
  { key: "low", label: "Under 4,000 m" },
];

const seasonsOf = (t: Trek): string[] =>
  Array.isArray(t.trekDetail?.bestSeasons)
    ? (t.trekDetail!.bestSeasons as string[]).map((x) => String(x).toLowerCase())
    : [];

function inCollection(t: Trek, key: CollectionKey): boolean {
  const d = t.trekDetail;
  if (!d || key === "all") return true;
  switch (key) {
    case "short":
      return d.durationDays <= 5;
    case "teahouse":
      return (d.accommodationType ?? "").toLowerCase().includes("teahouse");
    case "high":
      return d.maxAltitudeM >= 5000;
    case "spring":
      return seasonsOf(t).some((x) => x.includes("spring"));
    case "low":
      return d.maxAltitudeM < 4000;
  }
}

type Props = {
  treks: Trek[];
  regions: Array<{ slug: string; name: string; subtitle: string; count: number }>;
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
  const [collection, setCollection] = useState<CollectionKey>(
    (searchParams.get("set") as CollectionKey) || "all"
  );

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

  const filtered = useMemo(() => {
    let result = treks.filter((t) => {
      if (!t.trekDetail) return false;
      if (!inCollection(t, collection)) return false;
      if (filters.region && t.trekDetail.region !== filters.region) return false;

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
        const region = getRegion(t.trekDetail.region);
        const regionName = `${region.name} ${region.subtitle}`.toLowerCase();
        if (
          !t.name.toLowerCase().includes(q) &&
          !t.slug.toLowerCase().includes(q) &&
          !regionName.includes(q)
        )
          return false;
      }

      return true;
    });

    result = [...result].sort((a, b) => {
      const da = a.trekDetail!;
      const db = b.trekDetail!;
      switch (sort) {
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
  }, [treks, filters, sort, collection]);

  const collectionCounts = useMemo(() => {
    const map = {} as Record<CollectionKey, number>;
    for (const c of COLLECTIONS) {
      map[c.key] = treks.filter((t) => inCollection(t, c.key)).length;
    }
    return map;
  }, [treks]);

  const [showChips, setShowChips] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowChips(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const chipsRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const syncArrows = useCallback(() => {
    const el = chipsRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncArrows();
    window.addEventListener("resize", syncArrows);
    return () => window.removeEventListener("resize", syncArrows);
  }, [syncArrows]);

  const scrollChips = (dir: 1 | -1) => {
    chipsRef.current?.scrollBy({ left: dir * 260, behavior: "smooth" });
  };

  const pickCollection = (key: CollectionKey) => {
    setCollection(key);
    // a preset and a manual select can contradict each other — clear the overlap
    const clears: Partial<FilterState> =
      key === "short"
        ? { duration: "" }
        : key === "high"
          ? { difficulty: "" }
          : key === "spring"
            ? { season: "" }
            : key === "low"
              ? { difficulty: "" }
              : {};
    setFilters({ ...filters, ...clears });

    const params = new URLSearchParams(searchParams.toString());
    if (key === "all") params.delete("set");
    else params.set("set", key);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  return (
    <>
      {/* One sticky block: search + filters, then heading + chips + sort */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/70">
        <TrekFilterBar
          embedded
          filters={filters}
          onChange={setFilters}
          regions={regions.map((r) => ({ slug: r.slug, name: r.name }))}
        />

        <div
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-hidden transition-all duration-200 ${
            showChips ? "max-h-24 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          <div className="flex items-center gap-4 py-2">
            <h2 className="text-base sm:text-xl font-extrabold text-slate-900 whitespace-nowrap">
              Treks &amp; hikes{" "}
              <span className="text-slate-400 font-bold text-sm">({filtered.length})</span>
            </h2>

            {/* chips, scrollable with arrows when they overflow */}
            <div className="relative flex-1 min-w-0">
              <div
                ref={chipsRef}
                className="flex gap-2 overflow-x-auto no-scrollbar scroll-smooth"
              >
                {COLLECTIONS.map((c) => {
                  const active = collection === c.key;
                  return (
                    <button
                      key={c.key}
                      onClick={() => pickCollection(c.key)}
                      className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-bold transition-colors ${
                        active
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      }`}
                    >
                      {c.label}
                      {c.key !== "all" && (
                        <span className={`ml-1.5 text-[11px] ${active ? "text-white/60" : "text-slate-400"}`}>
                          {collectionCounts[c.key]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {canLeft && (
                <button
                  onClick={() => scrollChips(-1)}
                  aria-label="Scroll categories left"
                  className="absolute left-0 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-white shadow border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              {canRight && (
                <button
                  onClick={() => scrollChips(1)}
                  aria-label="Scroll categories right"
                  className="absolute right-0 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-white shadow border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="shrink-0 bg-white border border-slate-200 rounded-full px-3 py-1.5 text-[13px] font-semibold text-slate-700 focus:outline-none focus:border-sky-400"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.key} value={o.key}>
                  Sort: {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5">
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
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-3 sm:gap-x-5 lg:gap-x-6 gap-y-6 sm:gap-y-7 lg:gap-y-9">
            {filtered.map((t) => (
              <TrekCard
                key={t.poiId}
                poi={t}
                regionName={t.trekDetail ? getRegion(t.trekDetail.region).name : ""}
                coverImage={t.photos?.[0]?.url}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}