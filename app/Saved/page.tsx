import type { Metadata } from "next";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import SavedTabs from "@/app/components/saved/SavedTabs";

export const metadata: Metadata = {
  title: "Saved Treks & Permits",
  description: "Your saved treks, places and Nepal permits in one place.",
  robots: { index: false },
};

export default async function SavedPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const session = await auth();
  const userId = session?.user?.id;

  const [wishlist, permits] = await Promise.all([
    userId
      ? prisma.wishlist.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          include: {
            poi: {
              include: {
                geo: { select: { geoId: true, name: true, slug: true } },
              },
            },
          },
        })
      : Promise.resolve([]),
    prisma.permit.findMany({
      where: { type: "permit" },
      select: {
        slug: true,
        name: true,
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
  ]);

  const items = wishlist.map((w) => {
    const catTitle = w.poi.category.charAt(0).toUpperCase() + w.poi.category.slice(1);
    return {
      id: w.id,
      poiId: w.poi.poiId,
      name: w.poi.name,
      slug: w.poi.slug,
      category: w.poi.category,
      price: w.poi.price,
      rating: w.poi.rating,
      geoName: w.poi.geo.name,
      url: `/${catTitle}_Review-g${w.poi.geo.geoId}-d${w.poi.poiId}-${w.poi.slug}`,
      savedAt: w.createdAt.toISOString(),
    };
  });

  const permitOptions = permits
    .filter((permit) => permit.parent?.parent && permit.parent)
    .map((permit) => ({
      slug: permit.slug,
      name: permit.name,
      href: `/Nepal-Permits/${permit.parent!.parent!.slug}/${permit.parent!.slug}/${permit.slug}`,
      categoryName: permit.parent!.parent!.name,
      subcategoryName: permit.parent!.name,
    }));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <SavedTabs
        items={items}
        permitOptions={permitOptions}
        loggedIn={Boolean(userId)}
        initialTab={tab}
      />
    </div>
  );
}
