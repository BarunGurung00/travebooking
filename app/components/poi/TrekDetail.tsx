import Link from "next/link";
import {
    Mountain,
    Clock,
    Compass,
    Home,
    Star,
    MapPin,
    MapPinned,
    CalendarDays,
    Route,
    ShieldCheck,
    Sparkles,
} from "lucide-react";
import WishlistButton from "@/app/components/wishlist/WishlistButton";
import { difficultyColor } from "@/app/components/treks/constants";
import { prisma } from "@/lib/prisma";
import type { Poi, TrekDetail as TrekDetailRow, Geo } from "@prisma/client";

type PoiWithTrek = Poi & {
    trekDetail: TrekDetailRow;
    geo: Geo;
};

function Placeholder({ label }: { label: string }) {
    return (
        <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center">
            <p className="text-sm text-slate-400 italic">{label} — coming soon</p>
        </div>
    );
}

export default async function TrekDetail({ poi }: { poi: PoiWithTrek }) {
    const detail = poi.trekDetail;
    const permitSlugs = Array.isArray(detail.requiredPermitSlugs)
        ? (detail.requiredPermitSlugs as string[])
        : [];
    const bestSeasons = Array.isArray(detail.bestSeasons)
        ? (detail.bestSeasons as string[])
        : [];

    // Resolve permit slugs → full 4-level path
    const permitRows = permitSlugs.length
        ? await prisma.permit.findMany({
            where: { slug: { in: permitSlugs }, type: "permit" },
            include: {
                parent: {
                    include: { parent: { select: { slug: true } } },
                },
            },
        })
        : [];

    // Preserve input order (requiredPermitSlugs order) in UI
    const orderedPermits = permitSlugs
        .map((slug) => permitRows.find((p) => p.slug === slug))
        .filter((p): p is NonNullable<typeof p> => Boolean(p));

    // Related treks — same district, top 3 by rating
    const related = await prisma.poi.findMany({
        where: {
            category: "trek",
            geoId: poi.geoId,
            poiId: { not: poi.poiId },
            trekDetail: { isNot: null },
        },
        select: {
            poiId: true,
            geoId: true,
            slug: true,
            name: true,
            rating: true,
            trekDetail: {
                select: { durationDays: true, difficulty: true, maxAltitudeM: true },
            },
        },
        orderBy: [{ rating: "desc" }, { poiId: "asc" }],
        take: 3,
    });

    return (
        <div className="bg-slate-50 min-h-screen pb-16 -mx-4 sm:-mx-6 lg:-mx-8">
            {/* Hero */}
            <section className="bg-slate-900 text-white relative py-14">
                <div
                    className="absolute inset-0 bg-cover bg-center opacity-30"
                    style={{
                        backgroundImage: `url('/treks/${poi.slug}.jpg'), url('https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1920&q=80')`,
                    }}
                />
                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-3">
                        <Link href="/" className="hover:text-white">Home</Link>
                        <span>/</span>
                        <Link href="/Treks" className="hover:text-white">Treks</Link>
                        <span>/</span>
                        <span className="text-sky-400">{poi.geo.name}</span>
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                        <div>
                            <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
                                {poi.name}
                            </h1>
                            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-300">
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-4 h-4 text-sky-400" />
                                    {poi.geo.name} Region
                                </span>
                                {poi.rating !== null && (
                                    <span className="inline-flex items-center gap-1 font-bold text-white">
                                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                                        {poi.rating.toFixed(1)}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <WishlistButton poiId={poi.poiId} size="lg" />
                        </div>
                    </div>
                </div>
            </section>

            {/* At-a-Glance Strip */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
                            <Mountain className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Max Altitude</div>
                            <div className="text-sm font-extrabold text-slate-900">{detail.maxAltitudeM.toLocaleString()}m</div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
                            <Clock className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Duration</div>
                            <div className="text-sm font-extrabold text-slate-900">{detail.durationDays} Days</div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
                            <Compass className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Difficulty</div>
                            <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold border ${difficultyColor(detail.difficulty)}`}>
                                {detail.difficulty}
                            </span>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
                            <Home className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Stay</div>
                            <div className="text-sm font-extrabold text-slate-900">{detail.accommodationType ?? "Teahouse"}</div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                            <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                            <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Permits</div>
                            <div className="text-sm font-extrabold text-slate-900">
                                {orderedPermits.length} {orderedPermits.length === 1 ? "required" : "required"}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Main + Sidebar */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left column */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Overview */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6">
                        <h2 className="text-xl font-extrabold text-slate-900 mb-3">Trek Overview</h2>
                        {poi.description ? (
                            <p className="text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                                {poi.description}
                            </p>
                        ) : (
                            <Placeholder label="Overview" />
                        )}
                    </div>

                    {/* Start → End */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6">
                        <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                            <MapPinned className="w-5 h-5 text-sky-600" /> Start & End
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="rounded-xl bg-sky-50 border border-sky-100 px-4 py-3">
                                <div className="text-[11px] font-bold uppercase tracking-wide text-sky-700">Starts at</div>
                                <div className="text-sm font-extrabold text-slate-900 mt-0.5">{detail.startPoint}</div>
                            </div>
                            <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                                <div className="text-[11px] font-bold uppercase tracking-wide text-slate-600">Ends at</div>
                                <div className="text-sm font-extrabold text-slate-900 mt-0.5">{detail.endPoint}</div>
                            </div>
                        </div>
                        {detail.distanceKm !== null && (
                            <p className="mt-3 text-xs text-slate-500">
                                Total distance approx. <span className="font-bold text-slate-700">{detail.distanceKm} km</span>
                            </p>
                        )}
                    </div>

                    {/* Route summary */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6">
                        <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                            <Route className="w-5 h-5 text-sky-600" /> Route Summary
                        </h2>
                        {detail.routeSummary ? (
                            <p className="text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                                {detail.routeSummary}
                            </p>
                        ) : (
                            <Placeholder label="Route summary" />
                        )}
                    </div>

                    {/* Best seasons */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6">
                        <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
                            <CalendarDays className="w-5 h-5 text-sky-600" /> Best Seasons
                        </h2>
                        {bestSeasons.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {bestSeasons.map((s) => (
                                    <span
                                        key={s}
                                        className="px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-100"
                                    >
                                        {s}
                                    </span>
                                ))}
                            </div>
                        ) : (
                            <Placeholder label="Season guidance" />
                        )}
                    </div>

                    {/* Itinerary */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-6">
                        <h2 className="text-xl font-extrabold text-slate-900 mb-3">Day-by-Day Itinerary</h2>
                        {Array.isArray(detail.itinerary) && (detail.itinerary as unknown[]).length > 0 ? (
                            <ol className="space-y-3">
                                {(detail.itinerary as Array<{ day: number; title: string; description: string }>).map((d) => (
                                    <li key={d.day} className="rounded-xl border border-slate-200 p-4">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 text-xs font-extrabold">
                                                Day {d.day}
                                            </span>
                                            <span className="font-extrabold text-slate-900 text-sm">{d.title}</span>
                                        </div>
                                        <p className="text-sm text-slate-600">{d.description}</p>
                                    </li>
                                ))}
                            </ol>
                        ) : (
                            <Placeholder label="Day-by-day itinerary" />
                        )}
                    </div>

                    {/* Related treks */}
                    {related.length > 0 && (
                        <div className="bg-white rounded-2xl border border-slate-200 p-6">
                            <h2 className="text-xl font-extrabold text-slate-900 mb-3">
                                Other treks in {poi.geo.name}
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                {related.map((r) => (
                                    <Link
                                        key={r.poiId}
                                        href={`/Trek_Review-g${r.geoId}-d${r.poiId}-${r.slug}`}
                                        className="block rounded-xl border border-slate-200 hover:border-sky-500 hover:bg-sky-50/40 p-3 transition"
                                    >
                                        <div className="text-xs font-bold text-slate-800 line-clamp-2">{r.name}</div>
                                        {r.trekDetail && (
                                            <div className="mt-1 text-[11px] text-slate-500">
                                                {r.trekDetail.durationDays}d · {r.trekDetail.difficulty} · {r.trekDetail.maxAltitudeM.toLocaleString()}m
                                            </div>
                                        )}
                                    </Link>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Sidebar */}
                <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 sticky top-20">
                        <h3 className="text-base font-extrabold text-slate-900 mb-4 flex items-center justify-between">
                            Required Permits
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                                {orderedPermits.length}
                            </span>
                        </h3>

                        {orderedPermits.length > 0 ? (
                            <ul className="space-y-2">
                                {orderedPermits.map((p) => {
                                    const catSlug = p.parent?.parent?.slug ?? "";
                                    const subSlug = p.parent?.slug ?? "";
                                    const href = `/Nepal-Permits/${catSlug}/${subSlug}/${p.slug}`;
                                    return (
                                        <li key={p.id}>
                                            <Link
                                                href={href}
                                                className="block p-3 rounded-xl border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 transition"
                                            >
                                                <span className="text-xs font-bold text-slate-800">{p.name}</span>
                                                {(() => {
                                                    const costs = Array.isArray(p.costDetails) ? (p.costDetails as Array<{ label?: string; value?: string }>) : [];
                                                    const first = costs[0];
                                                    return first?.value ? (
                                                        <div className="text-[11px] text-slate-500 mt-0.5">{first.value}</div>
                                                    ) : null;
                                                })()}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="text-xs text-slate-500">
                                No special permits beyond standard TIMS / park fees.
                            </p>
                        )}

                        <Link
                            href="/Nepal-Permits"
                            className="mt-4 block text-center text-xs font-bold text-sky-600 hover:text-sky-700"
                        >
                            View all Nepal permits →
                        </Link>
                    </div>

                    <div className="bg-gradient-to-br from-sky-500 to-sky-600 rounded-2xl p-6 text-white">
                        <div className="flex items-center gap-2 mb-2">
                            <Sparkles className="w-4 h-4" />
                            <h3 className="text-sm font-extrabold uppercase tracking-wide">Plan this trek</h3>
                        </div>
                        <p className="text-xs text-sky-50 leading-relaxed">
                            AI-powered day-by-day itinerary tailored to your dates, fitness, and budget — coming soon.
                        </p>
                        <button
                            type="button"
                            disabled
                            className="mt-3 w-full py-2 rounded-xl bg-white/20 text-white text-xs font-bold cursor-not-allowed"
                        >
                            Coming soon
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
