import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getSubcategoryPage, type PermitRuleGroup } from "@/lib/permitPages";
import { formatPermitDate } from "@/lib/permitDisplay";
import PermitBreadcrumbs from "@/app/components/permits/PermitBreadcrumbs";
import PermitOverview from "@/app/components/permits/PermitOverview";
import PermitAtAGlance from "@/app/components/permits/PermitAtAGlance";
import PermitNotes from "@/app/components/permits/PermitNotes";
import PermitNationalityNote from "@/app/components/permits/PermitNationalityNote";
import PermitPagination from "@/app/components/permits/PermitPagination";
import PermitComparison from "@/app/components/permits/PermitComparison";
import PermitDirectoryCard from "@/app/components/permits/PermitDirectoryCard";
import PermitBanner from "@/app/components/permits/PermitBanner";

function ruleSummary(group: PermitRuleGroup): string {
  const parts: string[] = [];
  if (group.minGroup != null) parts.push(`Minimum group ${group.minGroup}`);
  if (group.guideRequired === true) parts.push("Guide required");
  else if (group.guideRequired === false) parts.push("No guide required");
  if (group.childPolicy) parts.push(group.childPolicy);
  if (group.nrnPolicy) parts.push(group.nrnPolicy);
  return parts.join(" · ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; subcategory: string }>;
}): Promise<Metadata> {
  const { category: categorySlug, subcategory: subcategorySlug } = await params;
  const data = await getSubcategoryPage(categorySlug, subcategorySlug);
  if (!data) return { title: "Nepal Permits — MyHimalayanTrip" };

  return {
    title: `Nepal ${data.subcategory.name} — ${data.category.name} | MyHimalayanTrip`,
    description:
      data.subcategory.description ??
      `Nepal permits in the ${data.subcategory.name} subcategory, with fees, validity and how to apply.`,
  };
}

export default async function SubcategoryPage({
  params,
}: {
  params: Promise<{ category: string; subcategory: string }>;
}) {
  const { category: categorySlug, subcategory: subcategorySlug } = await params;
  const data = await getSubcategoryPage(categorySlug, subcategorySlug);
  if (!data) notFound();

  const { category, subcategory, permits, ruleGroups, checkpointGroups, photoCards, siblings, previous, next } = data;
  const otherSiblings = siblings.filter((sibling) => sibling.slug !== subcategory.slug);

  return (
    <div className="mx-auto min-w-0 w-full max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
      <PermitBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Nepal Permits", href: "/Nepal-Permits" },
          { label: category.name, href: `/Nepal-Permits/${category.slug}` },
          { label: subcategory.name },
        ]}
      />

      <header className="max-w-4xl">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="shrink-0 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {subcategory.name}
          </h1>
          <p className="min-w-0 text-base leading-7 text-slate-500 sm:text-lg">
            {subcategory.description ?? "Yet to be added"}
          </p>
        </div>
      </header>

      {subcategory.lastVerified && (
        <p className="mt-2 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-500">
          Last verified: {formatPermitDate(subcategory.lastVerified)}
        </p>
      )}

      <PermitAtAGlance points={subcategory.quickSummary} />
      <PermitOverview text={subcategory.longDescription} />

      <div className="mt-3 max-w-4xl">
        <PermitNationalityNote />
      </div>

      <section aria-labelledby="permit-list" className="mt-6">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h2 id="permit-list" className="shrink-0 text-lg font-extrabold text-slate-700">
            Which permit do you need?
          </h2>
          <p className="min-w-0 basis-full text-xs text-slate-500 sm:basis-auto sm:text-sm">
            Compare fees, validity and who arranges them. Open a permit for the full
            details.
          </p>
        </div>

        <div className="mt-3">
          <PermitComparison permits={permits} />
        </div>
      </section>

      {ruleGroups.length > 0 && (
        <section aria-labelledby="permit-rules" className="mt-6 max-w-4xl">
          <h2 id="permit-rules" className="text-xl font-black text-slate-900">
            Rules &amp; exceptions
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Party size, guide, age and residency rules for these permits.
          </p>
          <ul className="mt-3 space-y-2">
            {ruleGroups.map((group) => (
              <li key={group.permitName} className="text-sm leading-6 text-slate-700">
                <span className="font-bold text-slate-900">{group.permitName}:</span>{" "}
                {ruleSummary(group)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {checkpointGroups.length > 0 && (
        <section aria-labelledby="permit-checkpoints" className="mt-6 max-w-4xl">
          <h2 id="permit-checkpoints" className="text-xl font-black text-slate-900">
            Where it&apos;s checked
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Typical checkpoints for the permits in this section.
          </p>
          <ul className="mt-3 space-y-2">
            {checkpointGroups.map((group) => (
              <li key={group.permitName} className="text-sm leading-6 text-slate-700">
                <span className="font-bold text-slate-900">{group.permitName}:</span>{" "}
                {group.locations.join(", ")}
              </li>
            ))}
          </ul>
        </section>
      )}

      <PermitNotes text={subcategory.notes} />

      <PermitBanner
        className="mt-6 max-w-5xl"
        src={subcategory.imageSrc}
        alt={subcategory.imageAlt ?? subcategory.name}
        caption={subcategory.imageCaption}
        credit={subcategory.imageCredit}
      />

      {photoCards.length > 0 && (
        <section aria-labelledby="permit-cards" className="mt-6">
          <h2 id="permit-cards" className="text-xl font-black text-slate-900">
            Permits in this subcategory
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Photo cards for permits that have images.
          </p>
          <div className="-mx-4 mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
            {photoCards.map((permit) => (
              <PermitDirectoryCard key={permit.slug} permit={permit} />
            ))}
          </div>
        </section>
      )}

      {otherSiblings.length > 0 && (
        <section aria-labelledby="other-subcategories" className="mt-6">
          <h2
            id="other-subcategories"
            className="text-xl font-black text-slate-900"
          >
            Other subcategories in {category.name}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {otherSiblings.map((sibling) => (
              <Link
                key={sibling.slug}
                href={`/Nepal-Permits/${category.slug}/${sibling.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:border-sky-300 hover:text-sky-700"
              >
                {sibling.name}
                <span className="text-slate-400">{sibling.permitCount}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <PermitPagination
        back={{ label: `Back to ${category.name}`, href: `/Nepal-Permits/${category.slug}` }}
        previous={
          previous
            ? {
                label: previous.name,
                href: `/Nepal-Permits/${category.slug}/${previous.slug}`,
              }
            : null
        }
        next={
          next
            ? { label: next.name, href: `/Nepal-Permits/${category.slug}/${next.slug}` }
            : null
        }
      />
    </div>
  );
}
