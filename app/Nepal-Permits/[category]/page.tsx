import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategoryPage } from "@/lib/permitPages";
import PermitBreadcrumbs from "@/app/components/permits/PermitBreadcrumbs";
import PermitOverview from "@/app/components/permits/PermitOverview";
import PermitAtAGlance from "@/app/components/permits/PermitAtAGlance";
import PermitNotes from "@/app/components/permits/PermitNotes";
import PermitNationalityNote from "@/app/components/permits/PermitNationalityNote";
import PermitPagination from "@/app/components/permits/PermitPagination";
import PermitDirectoryCard from "@/app/components/permits/PermitDirectoryCard";
import PermitSubCategoryCard from "@/app/components/permits/PermitSubCategoryCard";
import PermitBanner from "@/app/components/permits/PermitBanner";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: categorySlug } = await params;
  const data = await getCategoryPage(categorySlug);
  if (!data) return { title: "Nepal Permits — MyHimalayanTrip" };

  return {
    title: `Nepal ${data.category.name} — Fees, Rules & Subcategories | MyHimalayanTrip`,
    description:
      data.category.description ??
      `Permits and clearances in the ${data.category.name} category for travellers to Nepal.`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: categorySlug } = await params;
  const data = await getCategoryPage(categorySlug);
  if (!data) notFound();

  const { category, subcategories, permitCount, photoCards, previous, next } = data;

  const counts = (
    <>
      <span className="font-black text-slate-700">{subcategories.length}</span>{" "}
      subcategor{subcategories.length === 1 ? "y" : "ies"}
      <span aria-hidden className="mx-1.5 text-slate-300">·</span>
      <span className="font-black text-slate-700">{permitCount}</span>{" "}
      permit{permitCount === 1 ? "" : "s"}
    </>
  );

  return (
    <div className="mx-auto min-w-0 w-full max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
      <PermitBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Nepal Permits", href: "/Nepal-Permits" },
          { label: category.name },
        ]}
      />

      <header className="max-w-4xl">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="shrink-0 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {category.name}
            </h1>
            <p className="min-w-0 text-base leading-7 text-slate-500 sm:text-lg">
              {category.description ?? "Yet to be added"}
            </p>
          </div>
          <p className="hidden text-[11px] font-semibold text-slate-500 sm:block sm:text-xs">
            {counts}
          </p>
        </div>
        <p className="mt-2 text-[11px] font-semibold text-slate-500 sm:hidden">
          {counts}
        </p>
      </header>

      <PermitAtAGlance points={category.quickSummary} />
      <PermitOverview text={category.longDescription} />

      <section aria-labelledby="subcategories" className="mt-6">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h2 id="subcategories" className="shrink-0 text-lg font-extrabold text-slate-700">
            Choose a subcategory
          </h2>
          <p className="min-w-0 basis-full text-xs text-slate-500 sm:basis-auto sm:text-sm">
            Pick the type that matches your trip.
          </p>
        </div>

        {subcategories.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            {subcategories.map((subcategory) => (
              <PermitSubCategoryCard
                key={subcategory.id}
                categorySlug={category.slug}
                subcategory={subcategory}
                permitCount={subcategory.permitCount}
              />
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-dashed border-slate-300 p-8 text-center">
            <p className="text-sm font-bold text-slate-700">
              No subcategories in this category
            </p>
            <p className="mt-1 text-xs text-slate-500">Yet to be added</p>
          </div>
        )}
      </section>

      <div className="mt-5 max-w-4xl">
        <PermitNationalityNote />
      </div>

      <PermitNotes text={category.notes} />

      <PermitBanner
        className="mt-6 max-w-5xl"
        src={category.imageSrc}
        alt={category.imageAlt ?? category.name}
        caption={category.imageCaption}
        credit={category.imageCredit}
      />

      {photoCards.length > 0 && (
        <section aria-labelledby="permit-cards" className="mt-6">
          <h2 id="permit-cards" className="text-xl font-black text-slate-900">
            Permits in this category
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

      <PermitPagination
        back={{ label: "All permit categories", href: "/Nepal-Permits" }}
        previous={
          previous
            ? { label: previous.name, href: `/Nepal-Permits/${previous.slug}` }
            : null
        }
        next={next ? { label: next.name, href: `/Nepal-Permits/${next.slug}` } : null}
      />
    </div>
  );
}
