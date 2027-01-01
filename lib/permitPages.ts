import { cache } from "react";
import { prisma } from "@/lib/prisma";
import {
  feeText,
  permitHref,
  readCostDetails,
  readQuickSummary,
  readStringArray,
  type PermitPhotoCardData,
  type PermitSummary,
  type QuickSummary,
} from "@/lib/permitDisplay";

export type SubcategorySummary = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  longDescription: string | null;
  permitCount: number;
  examples: string[];
};

export type CategoryPageData = {
  category: {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    longDescription: string | null;
    quickSummary: QuickSummary[];
    notes: string | null;
    imageSrc: string | null;
    imageAlt: string | null;
    imageCaption: string | null;
    imageCredit: string | null;
  };
  subcategories: SubcategorySummary[];
  permitCount: number;
  photoCards: PermitPhotoCardData[];
  previous: { name: string; slug: string } | null;
  next: { name: string; slug: string } | null;
};

export type PermitRuleGroup = {
  permitName: string;
  minGroup: number | null;
  guideRequired: boolean | null;
  childPolicy: string | null;
  nrnPolicy: string | null;
};

export type SubcategoryPageData = {
  category: { id: number; name: string; slug: string };
  subcategory: {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    longDescription: string | null;
    quickSummary: QuickSummary[];
    notes: string | null;
    imageSrc: string | null;
    imageAlt: string | null;
    imageCaption: string | null;
    imageCredit: string | null;
    lastVerified: Date | null;
  };
  permits: PermitSummary[];
  ruleGroups: PermitRuleGroup[];
  checkpointGroups: { permitName: string; locations: string[] }[];
  photoCards: PermitPhotoCardData[];
  siblings: { name: string; slug: string; permitCount: number }[];
  previous: { name: string; slug: string } | null;
  next: { name: string; slug: string } | null;
};

/**
 * Category landing data: category + subcategories with live counts, photo
 * cards for permits that have images, and previous/next category navigation.
 * Wrapped in React cache so generateMetadata and the page share one query set.
 */
export const getCategoryPage = cache(async (categorySlug: string): Promise<CategoryPageData | null> => {
  const category = await prisma.permit.findFirst({
    where: { slug: categorySlug, type: "category", parentId: null },
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      longDescription: true,
      quickSummary: true,
      notes: true,
      imageSrc: true,
      imageAlt: true,
      imageCaption: true,
      imageCredit: true,
    },
  });
  if (!category) return null;

  const [subcategories, photoPermits, categories] = await Promise.all([
    prisma.permit.findMany({
      where: { parentId: category.id, type: "subcategory" },
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        longDescription: true,
        _count: { select: { children: true } },
        children: {
          where: { type: "permit" },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          take: 2,
          select: { name: true },
        },
      },
    }),
    prisma.permit.findMany({
      where: {
        type: "permit",
        imageSrc: { not: null },
        parent: { parentId: category.id },
      },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        name: true,
        slug: true,
        imageSrc: true,
        imageAlt: true,
        imageCredit: true,
        description: true,
        costDetails: true,
        validity: true,
        parent: { select: { slug: true } },
      },
    }),
    prisma.permit.findMany({
      where: { type: "category", parentId: null },
      orderBy: { displayOrder: "asc" },
      select: { name: true, slug: true },
    }),
  ]);

  const categoryIndex = categories.findIndex((item) => item.slug === category.slug);

  return {
    category: {
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      longDescription: category.longDescription,
      quickSummary: readQuickSummary(category.quickSummary),
      notes: category.notes,
      imageSrc: category.imageSrc,
      imageAlt: category.imageAlt,
      imageCaption: category.imageCaption,
      imageCredit: category.imageCredit,
    },
    subcategories: subcategories.map((subcategory) => ({
      id: subcategory.id,
      name: subcategory.name,
      slug: subcategory.slug,
      description: subcategory.description,
      longDescription: subcategory.longDescription,
      permitCount: subcategory._count.children,
      examples: subcategory.children.map((child) => child.name),
    })),
    permitCount: subcategories.reduce((sum, sub) => sum + sub._count.children, 0),
    photoCards: photoPermits.flatMap((permit) => {
      const imageSrc = permit.imageSrc;
      const parentSlug = permit.parent?.slug;
      if (!imageSrc || !parentSlug) return [];
      return [
        {
          name: permit.name,
          slug: permit.slug,
          href: permitHref(category.slug, parentSlug, permit.slug),
          imageSrc,
          imageAlt: permit.imageAlt,
          imageCredit: permit.imageCredit,
          description: permit.description,
          fee: feeText(readCostDetails(permit.costDetails)),
          validity: permit.validity,
          categoryName: category.name,
        },
      ];
    }),
    previous: categoryIndex > 0 ? categories[categoryIndex - 1] : null,
    next:
      categoryIndex >= 0 && categoryIndex < categories.length - 1
        ? categories[categoryIndex + 1]
        : null,
  };
});

/**
 * Subcategory decision data: the subcategory, its permits (as comparison
 * summaries), photo cards, its sibling subcategories and previous/next links.
 */
export const getSubcategoryPage = cache(
  async (categorySlug: string, subcategorySlug: string): Promise<SubcategoryPageData | null> => {
    const category = await prisma.permit.findFirst({
      where: { slug: categorySlug, type: "category", parentId: null },
      select: { id: true, name: true, slug: true },
    });
    if (!category) return null;

    const subcategory = await prisma.permit.findFirst({
      where: { slug: subcategorySlug, type: "subcategory", parentId: category.id },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        longDescription: true,
        quickSummary: true,
        notes: true,
        imageSrc: true,
        imageAlt: true,
        imageCaption: true,
        imageCredit: true,
        lastVerified: true,
      },
    });
    if (!subcategory) return null;

    const [permitRows, siblings] = await Promise.all([
      prisma.permit.findMany({
        where: { parentId: subcategory.id, type: "permit" },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          slug: true,
          description: true,
          costDetails: true,
          validity: true,
          arrangedBy: true,
          minGroup: true,
          guideRequired: true,
          childPolicy: true,
          nrnPolicy: true,
          imageSrc: true,
          imageAlt: true,
          imageCredit: true,
          lastVerified: true,
          checkpoints: true,
          checkedAt: true,
          rates: { orderBy: { displayOrder: "asc" } },
        },
      }),
      prisma.permit.findMany({
        where: { parentId: category.id, type: "subcategory" },
        orderBy: { displayOrder: "asc" },
        select: {
          name: true,
          slug: true,
          _count: { select: { children: true } },
        },
      }),
    ]);

    const siblingIndex = siblings.findIndex((sibling) => sibling.slug === subcategory.slug);
    const latestPermitVerified = permitRows.reduce<Date | null>((latest, permit) => {
      if (!permit.lastVerified) return latest;
      return latest && latest >= permit.lastVerified ? latest : permit.lastVerified;
    }, null);
    const lastVerified = subcategory.lastVerified ?? latestPermitVerified;

    return {
      category,
      subcategory: {
        id: subcategory.id,
        name: subcategory.name,
        slug: subcategory.slug,
        description: subcategory.description,
        longDescription: subcategory.longDescription,
        quickSummary: readQuickSummary(subcategory.quickSummary),
        notes: subcategory.notes,
        imageSrc: subcategory.imageSrc,
        imageAlt: subcategory.imageAlt,
        imageCaption: subcategory.imageCaption,
        imageCredit: subcategory.imageCredit,
        lastVerified,
      },
      permits: permitRows.map((permit) => ({
        id: permit.id,
        name: permit.name,
        slug: permit.slug,
        href: permitHref(category.slug, subcategory.slug, permit.slug),
        description: permit.description,
        costDetails: readCostDetails(permit.costDetails),
        rates: permit.rates.map((rate) => ({
          id: rate.id,
          nationality: rate.nationality,
          label: rate.label,
          season: rate.season,
          days: rate.days,
          amount: rate.amount,
          currency: rate.currency,
          unit: rate.unit,
          vatNote: rate.vatNote,
          note: rate.note,
        })),
        validity: permit.validity,
        arrangedBy: permit.arrangedBy,
        minGroup: permit.minGroup,
        guideRequired: permit.guideRequired,
      })),
      ruleGroups: permitRows.flatMap((permit) => {
        const hasRule =
          permit.minGroup != null ||
          permit.guideRequired != null ||
          permit.childPolicy ||
          permit.nrnPolicy;
        return hasRule
          ? [
              {
                permitName: permit.name,
                minGroup: permit.minGroup,
                guideRequired: permit.guideRequired,
                childPolicy: permit.childPolicy,
                nrnPolicy: permit.nrnPolicy,
              },
            ]
          : [];
      }),
      checkpointGroups: permitRows.flatMap((permit) => {
        const locations = readStringArray(permit.checkpoints ?? permit.checkedAt);
        return locations.length > 0 ? [{ permitName: permit.name, locations }] : [];
      }),
      photoCards: permitRows.flatMap((permit) => {
        const imageSrc = permit.imageSrc;
        if (!imageSrc) return [];
        return [
          {
            name: permit.name,
            slug: permit.slug,
            href: permitHref(category.slug, subcategory.slug, permit.slug),
            imageSrc,
            imageAlt: permit.imageAlt,
            imageCredit: permit.imageCredit,
            description: permit.description,
            fee: feeText(readCostDetails(permit.costDetails)),
            validity: permit.validity,
            categoryName: category.name,
          },
        ];
      }),
      siblings: siblings.map((sibling) => ({
        name: sibling.name,
        slug: sibling.slug,
        permitCount: sibling._count.children,
      })),
      previous: siblingIndex > 0 ? siblings[siblingIndex - 1] : null,
      next:
        siblingIndex >= 0 && siblingIndex < siblings.length - 1
          ? siblings[siblingIndex + 1]
          : null,
    };
  }
);
