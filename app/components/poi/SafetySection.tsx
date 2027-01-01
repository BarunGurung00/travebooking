import { LifeBuoy, ShieldAlert, ShieldCheck } from "lucide-react";
import type { SafetyData } from "@/lib/trekSections";

type Props = {
  data: SafetyData | null;
  derived: {
    headline: string;
    acclimatisation: string;
    symptoms: string[];
    treatment: string[];
  };
};

/** "Safety, Insurance & Emergency" — derived AMS guidance + editorial cover/contacts. */
export default function SafetySection({ data, derived }: Props) {
  return (
    <div id="safety" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
      <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
        <ShieldAlert className="w-5 h-5 text-sky-600" /> Safety, Insurance &amp; Emergency
      </h2>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
        <p className="text-sm text-amber-900 font-bold">{derived.headline}</p>
      </div>

      {(data?.insurance || data?.emergency) && (
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {data?.insurance && (
            <div className="rounded-xl border border-sky-100 bg-sky-50 p-4">
              <h3 className="mb-1 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-sky-900">
                <ShieldCheck className="h-4 w-4" aria-hidden /> Insurance &amp; evacuation
              </h3>
              {data.insurance.headline && (
                <p className="mb-2 text-sm font-bold text-sky-900">{data.insurance.headline}</p>
              )}
              <ul className="list-disc space-y-1 pl-4 text-xs text-sky-900/80">
                {data.insurance.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          )}

          {data?.emergency && (
            <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
              <h3 className="mb-1 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-rose-900">
                <LifeBuoy className="h-4 w-4" aria-hidden /> Emergency
              </h3>
              {data.emergency.headline && (
                <p className="mb-2 text-sm font-bold text-rose-900">{data.emergency.headline}</p>
              )}
              <ul className="list-disc space-y-1 pl-4 text-xs text-rose-900/80">
                {data.emergency.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="bg-sky-50 border border-sky-100 rounded-xl p-4 mb-4">
        <h3 className="font-bold text-sky-900 mb-1.5 text-sm">Acclimatisation</h3>
        <p className="text-xs text-sky-900/80 leading-relaxed">{derived.acclimatisation}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="border border-slate-200 rounded-xl p-4">
          <h3 className="font-bold text-slate-900 mb-2 text-sm">Symptoms</h3>
          <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
            {derived.symptoms.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="border border-slate-200 rounded-xl p-4">
          <h3 className="font-bold text-slate-900 mb-2 text-sm">Treatment</h3>
          <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
            {derived.treatment.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
