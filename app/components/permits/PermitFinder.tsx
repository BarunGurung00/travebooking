"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Info, X } from "lucide-react";
import { arrangedLabel } from "@/lib/permitDisplay";
import { SAARC_COUNTRIES } from "@/lib/saarc";
import PermitBookmarkButton from "./PermitBookmarkButton";

export type FinderPermit = {
  slug: string;
  name: string;
  href: string;
  requirements: { foreigner: boolean | null; saarc: boolean | null; nepali: boolean | null };
  arrangedBy?: string | null;
};

export type FinderTrek = { name: string; href: string; permitSlugs: string[] };

type Nationality = "foreigner" | "saarc" | "nepali";

const NATIONALITIES: { key: Nationality; label: string }[] = [
  { key: "foreigner", label: "International" },
  { key: "saarc", label: "SAARC" },
  { key: "nepali", label: "Nepali" },
];

/** "Which permits do I need?" — trek + nationality → permit list. */
export default function PermitFinder({
  treks,
  permits,
}: {
  treks: FinderTrek[];
  permits: FinderPermit[];
}) {
  const [trekHref, setTrekHref] = useState("");
  const [nationality, setNationality] = useState<Nationality>("foreigner");
  const [showNationalityInfo, setShowNationalityInfo] = useState(false);

  const trek = useMemo(() => treks.find((item) => item.href === trekHref), [trekHref, treks]);
  const permitBySlug = useMemo(
    () => new Map(permits.map((permit) => [permit.slug, permit])),
    [permits]
  );

  const results = useMemo(() => {
    if (!trek) return [];
    return trek.permitSlugs
      .map((slug) => permitBySlug.get(slug))
      .filter((permit): permit is FinderPermit => permit !== undefined);
  }, [trek, permitBySlug]);

  const nationalityLabel =
    NATIONALITIES.find((item) => item.key === nationality)?.label ?? "your";

  return (
    <div id="finder" className="scroll-mt-36">
      <h2 className="text-2xl font-black text-slate-900 mb-2">Check my permits</h2>
      <p className="text-sm text-slate-500 mb-4">
        Pick your trek and nationality to see the permits that apply.
      </p>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,26rem)_auto] sm:items-end sm:justify-start">
        <label className="block">
          <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Your trek
          </span>
          <div className="relative">
            <select
              value={trekHref}
              onChange={(event) => setTrekHref(event.target.value)}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3 pr-11 text-sm font-semibold text-slate-800 outline-none transition focus:border-sky-500"
            >
              <option value="">Choose a trek…</option>
              {treks.map((item) => (
                <option key={item.href} value={item.href}>
                  {item.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
              aria-hidden
            />
          </div>
        </label>

        <div className="relative">
          <div className="mb-1 flex items-center gap-1">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
              Nationality
            </span>
            <button
              type="button"
              onClick={() => setShowNationalityInfo((open) => !open)}
              aria-expanded={showNationalityInfo}
              aria-label="Which countries are SAARC, and what does International mean?"
              className="flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition-colors hover:text-sky-600"
            >
              <Info className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>

          {showNationalityInfo && (
                <div
                  role="dialog"
                  aria-label="SAARC countries and nationality rates"
                  className="absolute left-0 top-6 z-30 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
                >
                  <button
                    type="button"
                    onClick={() => setShowNationalityInfo(false)}
                    aria-label="Close SAARC country list"
                    className="absolute right-1.5 top-1.5 rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>

                  <p className="pr-6 text-[11px] font-black uppercase tracking-wide text-slate-500">
                    SAARC countries
                  </p>
                  <p className="mt-1 text-[11px] leading-4 text-slate-600">
                    <span className="font-bold text-slate-800">SAARC</span> rates apply to
                    nationals of:
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-1">
                    {SAARC_COUNTRIES.map((country) => (
                      <li
                        key={country}
                        className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700"
                      >
                        {country}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-[10px] leading-4 text-slate-400">
                    International = everyone else, including{" "}
                    <span className="font-bold text-slate-600">China</span>. Nepali
                    travellers have their own rate.
                  </p>
                </div>
          )}
          <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
            {NATIONALITIES.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setNationality(item.key)}
                aria-pressed={nationality === item.key}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  nationality === item.key
                    ? "bg-slate-200 text-slate-900"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-3 text-[11px] leading-4 text-slate-500">
        Fees and requirements differ for International, SAARC and Nepali travellers.
      </p>

      {trek ? (
        results.length > 0 ? (
          <ul className="mt-5 space-y-2">
            {results.map((permit) => {
              const required = permit.requirements[nationality];
              const notRequired = required === false;
              const howToGet = arrangedLabel(permit.arrangedBy);

              return (
                <li
                  key={permit.slug}
                  className={`rounded-xl border border-slate-200 px-4 py-3 ${
                    notRequired ? "bg-slate-50/70" : "bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={permit.href}
                          className={`text-sm font-bold hover:text-sky-600 ${
                            notRequired ? "text-slate-500" : "text-slate-900"
                          }`}
                        >
                          {permit.name}
                        </Link>

                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${
                            required === false
                              ? "bg-slate-100 text-slate-500"
                              : required === true
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {required === false
                            ? "Not required"
                            : required === true
                              ? "Required"
                              : "Check eligibility"}
                        </span>
                      </div>

                      {notRequired ? (
                        <p className="mt-1 text-[11px] leading-4 text-slate-400">
                          Not required for {nationalityLabel} travellers.
                        </p>
                      ) : (
                        howToGet && (
                          <p className="mt-1 text-[11px] leading-4 text-slate-500">
                            How to get:{" "}
                            <span className="font-semibold text-slate-700">
                              {howToGet}
                            </span>
                          </p>
                        )
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <PermitBookmarkButton permitId={permit.slug} savedToast />
                      <Link
                        href={permit.href}
                        className="text-xs font-bold text-sky-600 hover:text-sky-700"
                      >
                        Cost &amp; details →
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-5 text-sm text-slate-400">No permits have been added for this trek yet.</p>
        )
      ) : (
        <p className="mt-5 text-sm text-slate-400">
          Choose a trek above, or browse the categories below.
        </p>
      )}
    </div>
  );
}
