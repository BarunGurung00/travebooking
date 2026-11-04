import { prisma } from "@/lib/prisma";
import TreksGrid from "./TreksGrid";

export const metadata = {
  title: "Treks in Nepal — MyHimalayanTrip",
  description:
    "Browse 20 curated treks across Nepal — from 4-day Poon Hill to 21-day Kanchenjunga.",
};

export default async function TreksPage() {
  const treks = await prisma.poi.findMany({
    where: { category: "trek", trekDetail: { isNot: null } },
    select: {
      poiId: true,
      geoId: true,
      slug: true,
      name: true,
      rating: true,
      trekDetail: {
        select: {
          durationDays: true,
          difficulty: true,
          maxAltitudeM: true,
          accommodationType: true,
          requiredPermitSlugs: true,
        },
      },
    },
    orderBy: [{ rating: "desc" }, { poiId: "asc" }],
  });

  const geoIds = Array.from(new Set(treks.map((t) => t.geoId)));
  const geos = await prisma.geo.findMany({
    where: { geoId: { in: geoIds } },
    select: { geoId: true, name: true, slug: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex flex-col">
            <section className="bg-slate-900 text-white relative py-24">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-50"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1602479623676-86b0ca2449e3?q=80&w=2070&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D')`,
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center mt-4">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold bg-sky-500/20 text-sky-400 border border-sky-500/30 mb-3">
            Nepal Treks
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Trek Nepal — <span className="text-sky-400">{treks.length} routes</span>
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-200 max-w-xl mx-auto">
            From 4-day sunrise hikes to 21-day high-pass expeditions.
          </p>
        </div>
      </section>

      <TreksGrid
        treks={treks}
        regions={geos.map((g) => ({ geoId: g.geoId, name: g.name, slug: g.slug }))}
      />
    </div>
  );
}
