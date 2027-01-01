"use client";

import { Search, X, SlidersHorizontal, ChevronDown, MapPin, Clock, Mountain } from "lucide-react";
import { useState } from "react";
import { DIFFICULTY_OPTIONS, DURATION_BUCKETS } from "./constants";

export type FilterState = {
  region: string;
  duration: string;
  difficulty: string;
  season: string;
  search: string;
};

type Props = {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  regions: Array<{ slug: string; name: string }>;
  /** Rendered inside another sticky container: drop its own stickiness/padding. */
  embedded?: boolean;
};

export default function TrekFilterBar({ filters, onChange, regions, embedded = false }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const hasActive =
    filters.region || filters.duration || filters.difficulty || filters.search;

  const update = (patch: Partial<FilterState>) => onChange({ ...filters, ...patch });
  const clear = () =>
    onChange({ region: "", duration: "", difficulty: "", season: "", search: "" });

  const selectClass =
    "bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:border-slate-300 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100";

  return (
    <>
      {/* Desktop */}
      <div className={`hidden md:block ${embedded ? "" : "sticky top-16 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80"}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-2">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => update({ search: e.target.value })}
              placeholder="Search treks & hikes, or a region"
              aria-label="Search treks and hikes"
              className="w-full pl-10 pr-4 py-2 rounded-full border border-slate-200 bg-white text-[13px] font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-sky-400 focus:ring-4 focus:ring-sky-50"
            />
          </div>

          {[
            {
              key: "region" as const,
              icon: <MapPin className="w-3.5 h-3.5" />,
              value: filters.region,
              placeholder: "All regions",
              options: regions.map((r) => ({ value: r.slug, label: r.name })),
            },
            {
              key: "duration" as const,
              icon: <Clock className="w-3.5 h-3.5" />,
              value: filters.duration,
              placeholder: "Any duration",
              options: DURATION_BUCKETS.map((b) => ({ value: b.key, label: b.label })),
            },
            {
              key: "difficulty" as const,
              icon: <Mountain className="w-3.5 h-3.5" />,
              value: filters.difficulty,
              placeholder: "Any difficulty",
              options: DIFFICULTY_OPTIONS.map((d) => ({ value: d, label: d })),
            },
          ].map((f) => (
            <div key={f.key} className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                {f.icon}
              </span>
              <select
                aria-label={f.placeholder}
                value={f.value}
                onChange={(e) => update({ [f.key]: e.target.value } as Partial<FilterState>)}
                className={`appearance-none cursor-pointer rounded-full border pl-9 pr-9 py-2 text-[13px] font-semibold transition focus:outline-none focus:ring-4 focus:ring-sky-50 ${
                  f.value
                    ? "border-sky-300 bg-sky-50 text-sky-800"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                }`}
              >
                <option value="">{f.placeholder}</option>
                {f.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            </div>
          ))}

          {hasActive && (
            <button
              onClick={clear}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
            >
              <X className="w-3.5 h-3.5" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Mobile */}
      <div className={`md:hidden ${embedded ? "" : "sticky top-16 z-30 bg-white/95 backdrop-blur border-b border-slate-200"}`}>
        <div className="px-4 py-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => update({ search: e.target.value })}
              placeholder="Search treks & hikes"
              aria-label="Search treks and hikes"
              className="w-full pl-9 pr-3 py-2 rounded-full border border-slate-200 bg-white text-[13px] focus:outline-none focus:border-sky-400"
            />
          </div>
          <button
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-900 text-white text-sm font-bold"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
            {hasActive && <span className="ml-1 w-2 h-2 rounded-full bg-sky-400" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/50"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold">Filters</h3>
              <button onClick={() => setMobileOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Region</label>
                <select
                  value={filters.region}
                  onChange={(e) => update({ region: e.target.value })}
                  className={`${selectClass} w-full`}
                >
                  <option value="">All regions</option>
                  {regions.map((r) => (
                    <option key={r.slug} value={r.slug}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Duration</label>
                <select
                  value={filters.duration}
                  onChange={(e) => update({ duration: e.target.value })}
                  className={`${selectClass} w-full`}
                >
                  <option value="">Any duration</option>
                  {DURATION_BUCKETS.map((b) => (
                    <option key={b.key} value={b.key}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Difficulty</label>
                <select
                  value={filters.difficulty}
                  onChange={(e) => update({ difficulty: e.target.value })}
                  className={`${selectClass} w-full`}
                >
                  <option value="">Any difficulty</option>
                  {DIFFICULTY_OPTIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex gap-2">
              <button
                onClick={() => {
                  clear();
                  setMobileOpen(false);
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
              >
                Clear
              </button>
              <button
                onClick={() => setMobileOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-bold"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}