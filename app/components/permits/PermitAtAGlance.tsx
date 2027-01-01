import type { QuickSummary } from "@/lib/permitDisplay";

/**
 * Optional "At a glance" bullet list, fed by `Permit.quickSummary`.
 * Renders nothing until a category/subcategory has summary points.
 */
export default function PermitAtAGlance({ points }: { points: QuickSummary[] }) {
  if (points.length === 0) return null;

  return (
    <section aria-labelledby="permit-at-a-glance" className="mt-4 max-w-4xl">
      <h2
        id="permit-at-a-glance"
        className="text-[11px] font-black uppercase tracking-widest text-slate-500"
      >
        At a glance
      </h2>
      <ul className="mt-2 space-y-1.5 text-sm leading-6 text-slate-700">
        {points.map((point, index) => (
          <li key={index} className="flex gap-2">
            <span
              className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400"
              aria-hidden
            />
            <span>
              {point.label && (
                <span className="font-bold text-slate-900">{point.label}: </span>
              )}
              {point.value}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
