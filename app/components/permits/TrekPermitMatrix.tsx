"use client";

import { useState } from "react";
import Link from "next/link";
import { getRegion, regionOrder } from "@/lib/regions";

export type TrekPermitRow = {
  name: string;
  href: string;
  permits: { name: string; href: string }[];
  region?: string | null;
};

/** Treks per region shown before the "show all" button appears. */
const INITIAL_ROWS = 8;

/**
 * Trek → permits table, generated from `trekDetail.requiredPermitSlugs` and
 * grouped by `trekDetail.region`. Each region collapses to 8 treks so the
 * section stays short when the trek list grows.
 */
export default function TrekPermitMatrix({ rows }: { rows: TrekPermitRow[] }) {
  if (rows.length === 0) {
    return <p className="text-sm text-slate-400">Yet to be added</p>;
  }

  const groups = new Map<string, TrekPermitRow[]>();
  for (const row of rows) {
    const region = row.region?.trim() || "Other treks";
    const list = groups.get(region);
    if (list) list.push(row);
    else groups.set(region, [row]);
  }

  const orderedGroups = Array.from(groups.entries()).sort(
    ([a], [b]) => regionOrder(a) - regionOrder(b)
  );

  return (
    <div className="space-y-6">
      {orderedGroups.map(([region, regionRows]) => (
        <RegionTable key={region} region={region} rows={regionRows} />
      ))}
    </div>
  );
}

function RegionTable({ region, rows }: { region: string; rows: TrekPermitRow[] }) {
  const [showAll, setShowAll] = useState(false);
  const canCollapse = rows.length > INITIAL_ROWS;
  const visible = canCollapse && !showAll ? rows.slice(0, INITIAL_ROWS) : rows;
  const info = getRegion(region);

  return (
    <section aria-label={info.name}>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <h3 className="text-[13px] font-black uppercase tracking-wide text-sky-700">
          {info.name} Region
        </h3>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
          {rows.length} trek{rows.length === 1 ? "" : "s"}
        </span>
      </div>
      {info.subtitle && (
        <p className="mb-1 text-[11px] text-slate-500">{info.subtitle}</p>
      )}

      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-500">
              <th className="py-2 pr-4">Trek</th>
              <th className="py-2">Permits required</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.href} className="border-b border-slate-100 align-top">
                <td className="py-3 pr-4">
                  <Link
                    href={row.href}
                    className="font-bold text-slate-900 hover:text-sky-600"
                  >
                    {row.name}
                  </Link>
                </td>
                <td className="py-3">
                  {row.permits.length > 0 ? (
                    <span className="text-xs font-semibold leading-5 text-sky-700">
                      {row.permits.map((permit, index) => (
                        <span key={permit.href}>
                          <Link href={permit.href} className="hover:underline">
                            {permit.name}
                          </Link>
                          {index < row.permits.length - 1 && (
                            <span className="text-slate-400">, </span>
                          )}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Yet to be added</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {canCollapse && (
        <button
          type="button"
          onClick={() => setShowAll((open) => !open)}
          aria-expanded={showAll}
          className="mt-2 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-700"
        >
          {showAll ? "Show fewer treks" : `Show all ${rows.length} treks`}
        </button>
      )}
    </section>
  );
}
