import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { poiUrl } from "@/lib/geo";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  // ─── Search Geos ───
  const geos = await prisma.geo.findMany({
    where: {
      name: { contains: q },
    },
    take: 5,
    orderBy: { geoId: "asc" },
  });

  // ─── Search POIs ───
  const pois = await prisma.poi.findMany({
    where: {
      name: { contains: q },
    },
    take: 10,
    orderBy: { poiId: "asc" },
    include: {
      geo: {
        select: { geoId: true, name: true, slug: true, type: true },
      },
    },
  });

  // ─── Search permits ───
  const permits = await prisma.permit.findMany({
    where: {
      type: "permit",
      name: { contains: q },
    },
    take: 6,
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      parent: {
        select: {
          slug: true,
          name: true,
          parent: { select: { slug: true, name: true } },
        },
      },
    },
  });

  // ─── Build unified results ───
  const results = [
    ...geos.map((g) => ({
      type: "geo" as const,
      id: g.geoId,
      name: g.name,
      type_detail: g.type,       // "country" | "province" | "district" | "city"
      slug: g.slug,
      url: `/Tourism-g${g.geoId}-${g.slug}`,
      subtitle: g.type,
    })),
    ...pois.map((p) => ({
      type: "poi" as const,
      id: p.poiId,
      name: p.name,
      type_detail: p.category,   // "trek" | "hotel" | ...
      slug: p.slug,
      url: poiUrl(p, p.geo),
      subtitle: `${p.category} · ${p.geo.name}`,
    })),
    ...permits.flatMap((permit) => {
      const categorySlug = permit.parent?.parent?.slug;
      const subcategorySlug = permit.parent?.slug;
      if (!categorySlug || !subcategorySlug) return [];
      return [{
        type: "permit" as const,
        id: permit.id,
        name: permit.name,
        type_detail: "permit",
        slug: permit.slug,
        url: `/Nepal-Permits/${categorySlug}/${subcategorySlug}/${permit.slug}`,
        subtitle: `permit · ${permit.parent?.parent?.name ?? "Permits"}`,
      }];
    }),
  ];

  return NextResponse.json({ results });
}