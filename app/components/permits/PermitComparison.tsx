"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import {
  arrangedLabel,
  costValueLabel,
  feeText,
  rateAmountLabel,
  rateDetailLabel,
  rateNationalityLabel,
  withFreeNationalityCosts,
  withFreeNationalityRates,
  type PermitSummary,
} from "@/lib/permitDisplay";
import PermitInfoTip from "./PermitInfoTip";

/** Permits shown per subcategory before the "Show all" button appears. */
const INITIAL_ROWS = 8;
/** Show the name filter once a subcategory has more than this many permits. */
const FILTER_THRESHOLD = 5;

const NOT_ADDED = <span className="text-slate-400">Yet to be added</span>;

const COST_INFO = (
  <>
    <span className="block">
      • Rates vary by nationality (<strong>Nepali</strong>, <strong>SAARC</strong>, or other
      foreign nationals), season, and trek duration.
    </span>
    <span className="mt-1 block">
      • <strong>VAT:</strong> Some listed park fees exclude 13% VAT—check the rate note
      before paying.
    </span>
  </>
);

const VALIDITY_INFO = (
  <>
    <span className="block">
      • <strong>Single entry:</strong> Good for one continuous visit. Leaving the park ends
      the permit; re-entering requires a new one.
    </span>
    <span className="mt-1 block">
      • <strong>Duration:</strong> How long that entry lasts—the full length of your hike
      for mountain treks, 1 day for jungle parks, and fixed days for restricted areas.
    </span>
  </>
);

const ARRANGED_BY_INFO = (
  <>
    <span className="block">
      • <strong>Self-apply:</strong> Apply at the official counter, checkpoint, or portal.
    </span>
    <span className="mt-1 block">
      • <strong>Agency only:</strong> Must go through a registered Nepali trekking agency.
    </span>
    <span className="mt-1 block">
      • <strong>Self or agency:</strong> Either route works.
    </span>
    <span className="mt-1 block text-slate-400">
      • Exact offices and links are on each permit page.
    </span>
  </>
);

function ruleCue(permit: PermitSummary): string | null {
  const parts: string[] = [];
  if (permit.minGroup != null && permit.minGroup > 1) {
    parts.push(`Min. ${permit.minGroup} trekkers`);
  }
  if (permit.guideRequired === true) parts.push("Guide required");
  return parts.length > 0 ? parts.join(" · ") : null;
}

/**
 * Compare the permits in one subcategory.
 * Desktop: table. Mobile: stacked cards. Each row links to the permit page.
 * Lists longer than 8 get an in-page name filter + show-all toggle.
 */
export default function PermitComparison({ permits }: { permits: PermitSummary[] }) {
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const displayPermits = useMemo(
    () =>
      permits.map((permit) => ({
        ...permit,
        rates: withFreeNationalityRates(permit.rates),
        costDetails: withFreeNationalityCosts(permit.costDetails),
      })),
    [permits]
  );

  const activeQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!activeQuery) return displayPermits;
    return displayPermits.filter((permit) =>
      `${permit.name} ${permit.description ?? ""}`.toLowerCase().includes(activeQuery)
    );
  }, [displayPermits, activeQuery]);

  if (permits.length === 0) {
    return <p className="text-sm text-slate-400">Yet to be added</p>;
  }

  const hasSearch = permits.length > FILTER_THRESHOLD;
  const canCollapse = filtered.length > INITIAL_ROWS;
  const visible = canCollapse && !showAll ? filtered.slice(0, INITIAL_ROWS) : filtered;

  return (
    <div>
      {hasSearch && (
        <label className="relative mb-4 block sm:max-w-xs">
          <Search
            className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Filter ${permits.length} permits…`}
            aria-label="Filter permits by name"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm font-medium text-slate-800 outline-none transition focus:border-sky-500"
          />
        </label>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm text-slate-500">
            No permits match “{query.trim()}”.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop comparison table */}
          <div className="hidden border-y border-slate-200 md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Permit - {permits.length}</th>
                  <th className="px-4 py-3">
                    <span className="inline-flex items-center gap-1">
                      Cost
                      <PermitInfoTip label="Cost">{COST_INFO}</PermitInfoTip>
                    </span>
                  </th>
                  <th className="px-4 py-3">
                    <span className="inline-flex items-center gap-1">
                      Validity
                      <PermitInfoTip label="Validity">{VALIDITY_INFO}</PermitInfoTip>
                    </span>
                  </th>
                  <th className="px-4 py-3">
                    <span className="inline-flex items-center gap-1">
                      Arranged by
                      <PermitInfoTip label="Arranged by" align="right">
                        {ARRANGED_BY_INFO}
                      </PermitInfoTip>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((permit) => (
                  <tr
                    key={permit.id}
                    className="border-b border-slate-100 align-top last:border-b-0"
                  >
                    <td className="px-4 py-4">
                      <Link
                        href={permit.href}
                        className="font-bold text-slate-900 hover:text-sky-600"
                      >
                        {permit.name}
                      </Link>
                      {permit.description && (
                        <p className="mt-1 line-clamp-2 max-w-md text-xs leading-5 text-slate-500">
                          {permit.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-700">
                      {permit.rates.length > 0 ? (
                        <ul className="space-y-1.5">
                          {permit.rates.slice(0, 4).map((rate) => (
                            <li key={rate.id}>
                              <span className="text-slate-500">
                                {rateNationalityLabel(rate.nationality)}:{" "}
                              </span>
                              <span className="font-semibold text-slate-800">
                                {rateAmountLabel(rate)}
                              </span>
                              {rateDetailLabel(rate) && (
                                <span className="block text-[10px] leading-4 text-slate-400">
                                  {rateDetailLabel(rate)}
                                </span>
                              )}
                            </li>
                          ))}
                          {permit.rates.length > 4 && (
                            <li className="text-slate-400">
                              +{permit.rates.length - 4} more
                            </li>
                          )}
                        </ul>
                      ) : permit.costDetails.length > 0 ? (
                        <ul className="space-y-1">
                          {permit.costDetails.slice(0, 3).map((cost, index) => (
                            <li key={index}>
                              {cost.label && (
                                <span className="text-slate-500">{cost.label}: </span>
                              )}
                              <span className="font-semibold text-slate-800">
                                {costValueLabel(cost.value)}
                              </span>
                            </li>
                          ))}
                          {permit.costDetails.length > 3 && (
                            <li className="text-slate-400">
                              +{permit.costDetails.length - 3} more
                            </li>
                          )}
                        </ul>
                      ) : (
                        NOT_ADDED
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-700">
                      {permit.validity ?? NOT_ADDED}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-700">
                      <div>{arrangedLabel(permit.arrangedBy) ?? NOT_ADDED}</div>
                      {ruleCue(permit) && (
                        <div className="mt-1 text-[10px] leading-4 text-slate-400">
                          {ruleCue(permit)}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="space-y-3 md:hidden">
            {visible.map((permit) => (
              <li
                key={permit.id}
                className="rounded-2xl border border-slate-200 bg-white p-4"
              >
                <Link
                  href={permit.href}
                  className="font-bold text-slate-900 hover:text-sky-600"
                >
                  {permit.name}
                </Link>
                {permit.description && (
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
                    {permit.description}
                  </p>
                )}

                <dl className="mt-3 space-y-2 text-[11px]">
                  <div>
                    <dt className="flex items-center gap-1 font-bold uppercase tracking-wide text-slate-400">
                      Cost
                      <PermitInfoTip label="Cost">{COST_INFO}</PermitInfoTip>
                    </dt>
                    <dd className="mt-0.5 text-slate-700">
                      {permit.rates.length > 0 ? (
                        <ul className="space-y-1">
                          {permit.rates.map((rate) => (
                            <li key={rate.id}>
                              <span className="text-slate-500">
                                {rateNationalityLabel(rate.nationality)}:{" "}
                              </span>
                              <span className="font-semibold text-slate-800">
                                {rateAmountLabel(rate)}
                              </span>
                              {rateDetailLabel(rate) && (
                                <span className="block text-[10px] leading-4 text-slate-400">
                                  {rateDetailLabel(rate)}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        feeText(permit.costDetails) ?? NOT_ADDED
                      )}
                    </dd>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <dt className="flex items-center gap-1 font-bold uppercase tracking-wide text-slate-400">
                        Validity
                        <PermitInfoTip label="Validity">{VALIDITY_INFO}</PermitInfoTip>
                      </dt>
                      <dd className="mt-0.5 text-slate-700">
                        {permit.validity ?? NOT_ADDED}
                      </dd>
                    </div>
                    <div>
                      <dt className="flex items-center gap-1 font-bold uppercase tracking-wide text-slate-400">
                        Arranged by
                        <PermitInfoTip label="Arranged by">{ARRANGED_BY_INFO}</PermitInfoTip>
                      </dt>
                      <dd className="mt-0.5 text-slate-700">
                        {arrangedLabel(permit.arrangedBy) ?? NOT_ADDED}
                        {ruleCue(permit) && (
                          <span className="block text-[10px] leading-4 text-slate-400">
                            {ruleCue(permit)}
                          </span>
                        )}
                      </dd>
                    </div>
                  </div>
                </dl>

                <div className="mt-3 border-t border-slate-100 pt-3">
                  <Link
                    href={permit.href}
                    className="text-xs font-bold text-sky-600 hover:text-sky-700"
                  >
                    Cost &amp; details →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {canCollapse && (
        <button
          type="button"
          onClick={() => setShowAll((open) => !open)}
          aria-expanded={showAll}
          className="mt-3 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-700"
        >
          {showAll ? "Show fewer permits" : `Show all ${filtered.length} permits`}
        </button>
      )}
    </div>
  );
}
