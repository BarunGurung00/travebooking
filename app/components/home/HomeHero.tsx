import Link from "next/link";
import SearchBox from "@/app/components/SearchBox";

type PopularLink = { label: string; href: string };

export default function HomeHero({
  popular,
  trekCount,
  permitCount,
}: {
  popular: PopularLink[];
  trekCount: number;
  permitCount: number;
}) {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-5xl px-4 pb-6 pt-8 sm:px-6 sm:pb-8 sm:pt-12 lg:px-8">
        <div className="text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-sky-600">
            Nepal, end to end
          </p>
          <h1 className="mt-2 text-[28px] font-bold tracking-tight text-slate-900 sm:text-[40px]">
            Explore Nepal
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-500 sm:text-base">
            {trekCount} treks, {permitCount} permits, stays and an AI planner — one
            place for the whole trip.
          </p>

          <div className="mt-6">
            <SearchBox />
          </div>

          {popular.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
              <span className="font-semibold text-slate-400">Popular:</span>
              {popular.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1 font-semibold text-slate-600 transition-colors hover:border-sky-300 hover:text-sky-700"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
