import { cache } from "react";
import { prisma } from "./prisma";

/**
 * One permit page view: permit + its CMS modules + internal links.
 * Cached so generateMetadata and the page share the same query set.
 */
export const getPermitDetail = cache(
  async (categorySlug: string, subcategorySlug: string, permitSlug: string) => {
    const category = await prisma.permit.findFirst({
      where: { slug: categorySlug, type: "category", parentId: null },
      select: {
        id: true,
        name: true,
        slug: true,
        imageSrc: true,
        imageAlt: true,
        imageCredit: true,
      },
    });
    if (!category) return null;

    const subcategory = await prisma.permit.findFirst({
      where: { slug: subcategorySlug, type: "subcategory", parentId: category.id },
      select: {
        id: true,
        name: true,
        slug: true,
        imageSrc: true,
        imageAlt: true,
        imageCredit: true,
      },
    });
    if (!subcategory) return null;

    const permit = await prisma.permit.findFirst({
      where: { slug: permitSlug, type: "permit", parentId: subcategory.id },
      include: {
        rates: { orderBy: { displayOrder: "asc" } },
        images: { orderBy: { displayOrder: "asc" } },
        locations: { orderBy: { displayOrder: "asc" } },
      },
    });
    if (!permit) return null;

    const relatedSlugs = Array.isArray(permit.relatedSlugs)
      ? (permit.relatedSlugs as unknown[]).filter(
          (value): value is string => typeof value === "string"
        )
      : [];

    const relatedPermitRows =
      relatedSlugs.length > 0
        ? await prisma.permit.findMany({
            where: { slug: { in: relatedSlugs }, type: "permit" },
            select: {
              name: true,
              slug: true,
              description: true,
              imageSrc: true,
              images: {
                select: { kind: true, src: true },
                orderBy: { displayOrder: "asc" },
              },
              parent: {
                select: {
                  slug: true,
                  name: true,
                  parent: { select: { slug: true, name: true } },
                },
              },
            },
          })
        : [];

    const relatedPermits = relatedSlugs
      .map((slug) => relatedPermitRows.find((row) => row.slug === slug))
      .filter((row): row is NonNullable<typeof row> => Boolean(row))
      .flatMap((row) => {
        if (!row.parent?.parent || !row.parent.slug) return [];
        const href = `/Nepal-Permits/${row.parent.parent.slug}/${row.parent.slug}/${row.slug}`;
        const imageSrc =
          row.images.find((image) => image.kind === "landmark")?.src ??
          row.images.find((image) => image.kind === "document")?.src ??
          row.imageSrc ??
          null;
        return [
          {
            name: row.name,
            href,
            cardHref: href.replace(/^\/Nepal-Permits/, "/nepal-permits"),
            summary:
              row.description?.trim() ||
              row.parent?.name ||
              "Permit details and requirements.",
            imageSrc,
          },
        ];
      });

    const explicitTrekSlugs = Array.isArray(permit.relatedTrekSlugs)
      ? (permit.relatedTrekSlugs as unknown[]).filter(
          (value): value is string => typeof value === "string"
        )
      : [];

    const treks = await prisma.trekDetail.findMany({
      select: {
        requiredPermitSlugs: true,
        coverImage: true,
        routeSummary: true,
        durationDays: true,
        difficulty: true,
        poi: { select: { name: true, slug: true, poiId: true, geoId: true } },
      },
    });

    const relatedTreks = treks
      .flatMap((trek) => {
        const slugs = Array.isArray(trek.requiredPermitSlugs)
          ? (trek.requiredPermitSlugs as unknown[]).filter(
              (value): value is string => typeof value === "string"
            )
          : [];
        if (!slugs.includes(permit.slug) && !explicitTrekSlugs.includes(trek.poi.slug)) {
          return [];
        }
        const href = `/Trek_Review-g${trek.poi.geoId}-d${trek.poi.poiId}-${trek.poi.slug}`;
        return [
          {
            name: trek.poi.name,
            href,
            cardHref: href,
            summary:
              trek.routeSummary?.trim() ||
              `${trek.durationDays} days · ${trek.difficulty}`,
            imageSrc: trek.coverImage ?? null,
          },
        ];
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    return { category, subcategory, permit, relatedPermits, relatedTreks };
  }
);
