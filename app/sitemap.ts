import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://myhimalayantrip.com";

  // 1. Static Routes
  const staticRoutes = [
    "",
    "/Treks",
    "/Nepal-Permits",
    "/Destinations",
    "/Transport",
    "/PlanWithAI",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.8,
  }));

  // 2. Dynamic Treks (POIs)
  const treks = await prisma.poi.findMany({
    where: { category: "trek" },
    select: { poiId: true, geoId: true, slug: true },
  });

  const trekRoutes = treks.map((t) => ({
    url: `${baseUrl}/Trek_Review-g${t.geoId}-d${t.poiId}-${t.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.9,
  }));

  // 3. Dynamic Permits
  // We need the full 4-level path: category / subcategory / slug
  const permits = await prisma.permit.findMany({
    where: { type: "permit" },
    include: {
      parent: {
        include: { parent: { select: { slug: true } } },
      },
    },
  });

  const permitRoutes = permits.map((p) => {
    const categorySlug = p.parent?.parent?.slug ?? "";
    const subcategorySlug = p.parent?.slug ?? "";
    return {
      url: `${baseUrl}/Nepal-Permits/${categorySlug}/${subcategorySlug}/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    };
  });

  return [...staticRoutes, ...trekRoutes, ...permitRoutes];
}
