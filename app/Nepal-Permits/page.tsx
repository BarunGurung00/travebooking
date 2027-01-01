import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatPermitDate } from "@/lib/permitDisplay";
import PermitFinder from "@/app/components/permits/PermitFinder";
import SavedPermitsPanel from "@/app/components/permits/SavedPermitsPanel";
import TrekPermitMatrix from "@/app/components/permits/TrekPermitMatrix";
import PermitDirectoryCard from "@/app/components/permits/PermitDirectoryCard";

export const metadata: Metadata = {
  title: "Nepal Permits & Clearances — The Complete Guide (2026)",
  description:
    "Which permits and clearances you need for your Nepal trek: TIMS, national park and conservation area permits, restricted areas, climbing and special clearances — with fees by nationality.",
};

function readRequirements(raw: unknown) {
  const record = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    foreigner: typeof record.foreigner === "boolean" ? record.foreigner : null,
    saarc: typeof record.saarc === "boolean" ? record.saarc : null,
    nepali: typeof record.nepali === "boolean" ? record.nepali : null,
  };
}

export default async function NepalPermitsPage() {
  const [categories, permitRows, trekRows, directoryPermits, latestVerified] = await Promise.all([
    prisma.permit.findMany({
      where: { type: "category", parentId: null },
      orderBy: { displayOrder: "asc" },
      include: {
        children: {
          where: { type: "subcategory" },
          include: { _count: { select: { children: true } } },
        },
      },
    }),
    prisma.permit.findMany({
      where: { type: "permit" },
      select: {
        slug: true,
        name: true,
        requirements: true,
        arrangedBy: true,
        parent: { select: { slug: true, parent: { select: { slug: true } } } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.trekDetail.findMany({
      select: {
        poiId: true,
        region: true,
        requiredPermitSlugs: true,
        poi: { select: { name: true, slug: true, geoId: true } },
      },
      orderBy: { poiId: "asc" },
    }),
    prisma.permit.findMany({
      where: { type: "permit", imageSrc: { not: null } },
      select: {
        name: true,
        slug: true,
        description: true,
        imageSrc: true,
        imageAlt: true,
        imageCredit: true,
        costDetails: true,
        validity: true,
        arrangedBy: true,
        parent: {
          select: {
            slug: true,
            name: true,
            parent: { select: { slug: true, name: true } },
          },
        },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    }),
    prisma.permit.aggregate({
      where: { type: { in: ["category", "subcategory", "permit"] } },
      _max: { lastVerified: true },
    }),
  ]);

  const permitOptions = permitRows.map((permit) => ({
    slug: permit.slug,
    name: permit.name,
    href:
      permit.parent?.parent?.slug && permit.parent.slug
        ? `/Nepal-Permits/${permit.parent.parent.slug}/${permit.parent.slug}/${permit.slug}`
        : "/Nepal-Permits",
    requirements: readRequirements(permit.requirements),
    arrangedBy: permit.arrangedBy,
  }));


  const trekOptions = trekRows
    .map((trek) => ({
      name: trek.poi.name,
      href: `/Trek_Review-g${trek.poi.geoId}-d${trek.poiId}-${trek.poi.slug}`,
      permitSlugs: Array.isArray(trek.requiredPermitSlugs)
        ? (trek.requiredPermitSlugs as string[])
        : [],
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const categoryCards = categories.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    imageSrc: category.imageSrc,
    imageAlt: category.imageAlt,
    permitCount: category.children.reduce((total, sub) => total + sub._count.children, 0),
    subcategories: category.children.map((sub) => ({
      name: sub.name,
      slug: sub.slug,
      count: sub._count.children,
    })),
  }));

  const permitBySlug = new Map(permitOptions.map((permit) => [permit.slug, permit]));

  const matrixRows = trekRows.map((trek) => {
    const permitSlugs = Array.isArray(trek.requiredPermitSlugs)
      ? (trek.requiredPermitSlugs as string[])
      : [];
    return {
      name: trek.poi.name,
      href: `/Trek_Review-g${trek.poi.geoId}-d${trek.poiId}-${trek.poi.slug}`,
      region: trek.region,
      permits: permitSlugs
        .map((slug) => permitBySlug.get(slug))
        .filter((permit): permit is (typeof permitOptions)[number] => Boolean(permit))
        .map((permit) => ({ name: permit.name, href: permit.href })),
    };
  });

  const directoryCards = directoryPermits
    .filter((permit) => permit.imageSrc && permit.parent?.parent && permit.parent)
    .map((permit) => {
      const costs = Array.isArray(permit.costDetails)
        ? (permit.costDetails as Array<{ label?: unknown; value?: unknown }>)
        : [];
      const firstCost = costs[0];
      const fee =
        firstCost && typeof firstCost.value === "string"
          ? `${typeof firstCost.label === "string" ? `${firstCost.label}: ` : ""}${firstCost.value}`
          : null;

      return {
        name: permit.name,
        slug: permit.slug,
        href: `/Nepal-Permits/${permit.parent!.parent!.slug}/${permit.parent!.slug}/${permit.slug}`,
        imageSrc: permit.imageSrc!,
        imageAlt: permit.imageAlt,
        imageCredit: permit.imageCredit,
        description: permit.description,
        fee,
        validity: permit.validity,
        categoryName: permit.parent!.parent!.name,
      };
    });

  const savedPermitOptions = permitOptions.map((permit) => ({
    slug: permit.slug,
    name: permit.name,
    href: permit.href,
  }));

  return (
    <div className="w-full">
      {/* HERO */}
      <section
        id="permits-hero"
        className="relative overflow-hidden bg-sky-700 text-white pt-4 pb-8"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-sky-800/10 to-sky-900/40"
        />
        <div className="relative max-w-4xl mx-auto px-4 text-center">
          {latestVerified._max.lastVerified && (
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3.5 py-1 text-xs font-extrabold">
              Last verified: {formatPermitDate(latestVerified._max.lastVerified)}
            </span>
          )}
          <h1 className="text-2xl sm:text-5xl font-black tracking-tight">
            Nepal Permits &amp; Clearances
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/80 max-w-xl mx-auto">
            Find the permits your trek needs, see what they cost for your nationality, and learn who arranges them.
          </p>
        </div>
      </section>

      <div className="min-w-0 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SavedPermitsPanel permits={savedPermitOptions} />

        <div className="grid grid-cols-1 gap-8 pb-20 lg:grid-cols-[280px_1fr]">
          {/* STICKY TOC */}
          <aside className="hidden lg:block">
            <div className="sticky top-36">
              <div className="max-h-[calc(100vh-11rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h2 className="mb-2.5 text-[13px] font-black uppercase tracking-widest text-slate-500">
                  On this page
                </h2>
                <ul className="space-y-0.5">
                  <li>
                    <a href="#finder" className="block rounded-lg px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-white hover:text-sky-700">
                      Check my permits
                    </a>
                  </li>
                  <li>
                    <a href="#categories" className="block rounded-lg px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-white hover:text-sky-700">
                      Browse permit types
                    </a>
                    {categoryCards.length > 0 && (
                      <ul className="mt-0.5 space-y-0.5 border-l border-slate-200 pl-3">
                        {categoryCards.map((category) => (
                          <li key={category.id}>
                            <Link
                              href={`/Nepal-Permits/${category.slug}`}
                              className="block rounded-lg px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-white hover:text-sky-700"
                            >
                              {category.name}
                            </Link>
                            {category.subcategories.length > 0 && (
                              <ul className="mt-0 space-y-0 pl-2">
                                {category.subcategories.map((sub) => (
                                  <li key={sub.slug}>
                                    <Link
                                      href={`/Nepal-Permits/${category.slug}/${sub.slug}`}
                                      className="block rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-white hover:text-sky-700"
                                    >
                                      {sub.name}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                  <li>
                    <a href="#treks" className="block rounded-lg px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-white hover:text-sky-700">
                      Permits by trek
                    </a>
                  </li>
                  <li>
                    <a href="#directory" className="block rounded-lg px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-white hover:text-sky-700">
                      Permit directory
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </aside>

          <main className="min-w-0 space-y-10">
            {/* FINDER */}
            <PermitFinder treks={trekOptions} permits={permitOptions} />

            {/* CATEGORIES */}
            <section id="categories" className="scroll-mt-36">
              <h2 className="text-2xl font-black text-slate-900 mb-2">Browse permit types</h2>
              <p className="text-sm text-slate-500 mb-4">
                Entry, trekking, climbing and special clearances — plus upcoming research and equipment permits.
              </p>

              {categoryCards.length > 0 ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {categoryCards.map((category) => (
                    <Link
                      key={category.id}
                      href={`/Nepal-Permits/${category.slug}`}
                      className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-sky-300 hover:shadow-sm"
                    >
                      {category.imageSrc && (
                        <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">
                          <Image
                            src={category.imageSrc}
                            alt={category.imageAlt ?? category.name}
                            fill
                            sizes="(min-width: 768px) 50vw, 100vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        </div>
                      )}
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-sky-700">
                          {category.name}
                        </h3>
                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {category.permitCount} permit{category.permitCount === 1 ? "" : "s"}
                        </span>
                      </div>
                      {category.description && (
                        <p className="mt-1.5 text-xs leading-5 text-slate-600">{category.description}</p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {category.subcategories.map((sub) => (
                          <span
                            key={sub.slug}
                            className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                          >
                            {sub.name} · {sub.count}
                          </span>
                        ))}
                        {category.permitCount === 0 && (
                          <span className="text-[11px] font-semibold text-slate-400">Yet to be added</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">Yet to be added</p>
              )}
            </section>

            {/* TREKS */}
            <section id="treks" className="scroll-mt-36">
              <h2 className="text-2xl font-black text-slate-900 mb-2">Permits by trek</h2>
              <p className="text-sm text-slate-500 mb-4">
                Every trek in the database and the permits it requires.
              </p>
              <TrekPermitMatrix rows={matrixRows} />
            </section>

            {/* DIRECTORY */}
            <section id="directory" className="scroll-mt-36">
              <h2 className="text-2xl font-black text-slate-900 mb-2">Permit directory</h2>
              <p className="text-sm text-slate-500 mb-4">
                Swipe through the permits and open the one you need.
              </p>
              {directoryCards.length > 0 ? (
                <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
                  {directoryCards.map((permit) => (
                    <PermitDirectoryCard key={permit.slug} permit={permit} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400">Yet to be added</p>
              )}
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}
