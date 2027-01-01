import { BusFront, CalendarClock, Plane, Timer } from "lucide-react";
import type { GettingThereData, GettingThereLeg } from "@/lib/trekSections";
import SectionEmpty from "@/app/components/ui/SectionEmpty";

type Props = {
  data: GettingThereData | null;
  verifiedAt?: string | null;
};

function LegCard({
  leg,
  tone,
  icon: Icon,
}: {
  leg: GettingThereLeg;
  tone: "inbound" | "outbound";
  icon: typeof Plane;
}) {
  const chip =
    tone === "inbound"
      ? "bg-sky-50 text-sky-700 border-sky-100"
      : "bg-amber-50 text-amber-700 border-amber-100";

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${chip}`}>
          <Icon className="h-3 w-3" aria-hidden />
          {leg.label ?? (tone === "inbound" ? "Inbound" : "Outbound")}
        </span>
        {leg.meta && (
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] font-semibold text-slate-400">
            <Timer className="h-3 w-3" aria-hidden />
            {leg.meta}
          </span>
        )}
      </div>

      {leg.title && <h3 className="text-base font-extrabold leading-snug text-slate-900">{leg.title}</h3>}
      {leg.summary && <p className="mt-1.5 text-xs leading-5 text-slate-600">{leg.summary}</p>}

      {leg.options.length > 0 && (
        <div className="mt-3 space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
          {leg.options.map((option) => (
            <div key={option.label} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span className="text-[11px] font-bold text-slate-700">{option.label}</span>
              {option.cost && <span className="text-[11px] font-semibold text-slate-500">{option.cost}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** "Arrival & Departure Transport" — inbound/outbound legs plus the schedule rule. */
export default function GettingThereSection({ data, verifiedAt }: Props) {
  return (
    <div id="getting-there" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
      <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
        <BusFront className="w-5 h-5 text-sky-600" /> Arrival &amp; Departure Transport
      </h2>

      {!data ? (
        <SectionEmpty />
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {data?.inbound && <LegCard leg={data.inbound} tone="inbound" icon={Plane} />}
        {data?.outbound && <LegCard leg={data.outbound} tone="outbound" icon={BusFront} />}

        {data?.buffer && (
          <div className="flex flex-col rounded-2xl bg-slate-900 p-5 text-white">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-sky-200">
              <CalendarClock className="h-3 w-3" aria-hidden />
              Schedule rule
            </span>
            <h3 className="mt-2 text-base font-extrabold leading-snug">
              {data.buffer.title ?? `Build ${data.buffer.days ?? 2} buffer days`}
            </h3>

            {data.buffer.reasons.length > 0 && (
              <ol className="mt-2 space-y-2 text-[11px] leading-5 text-slate-300">
                {data.buffer.reasons.map((reason, index) => (
                  <li key={reason} className="flex gap-2">
                    <span className="font-extrabold text-sky-300">{index + 1}.</span>
                    <span>{reason}</span>
                  </li>
                ))}
              </ol>
            )}

            {data.buffer.tip && (
              <p className="mt-auto pt-3 text-[11px] leading-5 text-slate-400 border-t border-white/10">
                <span className="font-bold text-slate-200">Pro tip:</span> {data.buffer.tip}
              </p>
            )}
          </div>
        )}
      </div>

      {verifiedAt && (
        <p className="mt-3 text-[11px] text-slate-400">Transport details checked {verifiedAt}.</p>
      )}
    </div>
  );
}
