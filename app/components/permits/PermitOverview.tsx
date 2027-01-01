import ReadMore from "@/app/components/ui/ReadMore";
import SectionEmpty from "@/app/components/ui/SectionEmpty";

/**
 * Overview writing space shown directly under the category/subcategory name.
 * Text comes from `Permit.longDescription`; nothing is hardcoded.
 */
export default function PermitOverview({ text }: { text: string | null }) {
  return (
    <section aria-labelledby="permit-overview" className="mt-4 max-w-4xl">
      <h2
        id="permit-overview"
        className="text-base font-black uppercase tracking-wide text-slate-700"
      >
        Overview
      </h2>
      {text ? (
        <ReadMore className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700 sm:text-[15px] sm:leading-7">
          {text}
        </ReadMore>
      ) : (
        <div className="mt-2">
          <SectionEmpty />
        </div>
      )}
    </section>
  );
}
