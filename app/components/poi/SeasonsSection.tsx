"use client";

import { useState } from "react";
import { CloudRain, Leaf, Snowflake, Sun } from "lucide-react";
import type { SeasonsData } from "@/lib/trekSections";
import SectionEmpty from "@/app/components/ui/SectionEmpty";

const ICONS = [Leaf, Sun, Snowflake, CloudRain];

/** "Best Time & Weather" — renders only DB-backed season records. */
export default function SeasonsSection({ data }: { data: SeasonsData | null }) {
  const [active, setActive] = useState(0);

  return (
    <div id="seasons" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
      <h2 className="text-xl font-extrabold text-slate-900 mb-3">Best Time &amp; Weather</h2>

      {!data ? (
        <SectionEmpty />
      ) : (
        <>
          {data.summary && <p className="mb-3 text-xs text-slate-500">{data.summary}</p>}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
            {data.seasons.map((season, index) => {
              const Icon = ICONS[index % ICONS.length];
              const isActive = index === active;
              return (
                <button
                  key={season.name}
                  type="button"
                  onClick={() => setActive(index)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-3 py-3 text-xs font-bold transition ${
                    isActive
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  <span>{season.name}</span>
                  {season.months && <span className="text-[10px] font-semibold opacity-70">{season.months}</span>}
                </button>
              );
            })}
          </div>

          {(() => {
            const season = data.seasons[Math.min(active, data.seasons.length - 1)];
            const rows = [
              ["Temperature", season.temperatures],
              ["Visibility", season.visibility],
              ["Crowds", season.crowds],
              ["Flights", season.flightNotes],
            ].filter(([, value]) => Boolean(value));

            return (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-slate-900">
                    {season.name}
                    {season.months && <span className="ml-1 text-xs font-medium text-slate-400">({season.months})</span>}
                  </h3>
                  {season.rating && (
                    <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-sky-700">
                      {season.rating}
                    </span>
                  )}
                </div>

                {rows.length > 0 ? (
                  <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                    {rows.map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</dt>
                        <dd className="text-slate-700">{value}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <SectionEmpty label="Details yet to be added." />
                )}

                {season.notes && <p className="mt-2 text-xs leading-5 text-slate-600">{season.notes}</p>}
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}
