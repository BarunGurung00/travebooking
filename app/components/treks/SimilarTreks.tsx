import Link from "next/link";
import TrekCard from "./TrekCard";
import type { SimilarTrek } from "@/lib/similarTreks";

type Props = {
  treks: (SimilarTrek & { geo: { name: string } })[];
};

/** Server-rendered "Similar treks" row at the bottom of a trek page. */
export default function SimilarTreks({ treks }: Props) {
  if (treks.length === 0) return null;

  return (
    <section aria-labelledby="similar-treks" className="mt-2 min-w-0 border-t border-slate-200 pt-6">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="similar-treks" className="text-xl font-extrabold text-slate-900">
          Similar treks
        </h2>
        <Link href="/Treks" className="text-xs font-bold text-sky-600 hover:text-sky-700">
          View all treks →
        </Link>
      </div>

      <div className="flex min-w-0 snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-8 sm:overflow-visible lg:grid-cols-3">
        {treks.map((trek) => (
          <div key={trek.poiId} className="w-[78%] shrink-0 snap-start sm:w-auto">
            <TrekCard poi={trek} regionName={trek.geo.name} coverImage={trek.photos?.[0]?.url} />
          </div>
        ))}
      </div>
    </section>
  );
}
