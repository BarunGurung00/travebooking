"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mountain, Clock, Compass, Home, Star, MapPin, Route, ShieldCheck, Sparkles, Heart,
  Wallet, Dumbbell, Backpack, HelpCircle, ChevronDown, ChevronUp, Check, X, Info
} from "lucide-react";
import WishlistButton from "@/app/components/wishlist/WishlistButton";
import SaveTrekButton from "@/app/components/wishlist/SaveTrekButton";
import TrekFeedback from "@/app/components/poi/TrekFeedback";
import ReadMore from "@/app/components/ui/ReadMore";
import { difficultyColor } from "@/app/components/treks/constants";
import TrekPhotoGallery from "@/app/components/poi/TrekPhotoGallery";
import SeasonsSection from "@/app/components/poi/SeasonsSection";
import type { Poi, TrekDetail as TrekDetailRow, Geo } from "@prisma/client";
import PermitBookmarkButton from "@/app/components/permits/PermitBookmarkButton";
import TrekTOC from "@/app/components/treks/TrekTOC";
import TrekTOCMobile from "@/app/components/treks/TrekTOCMobile";
import { usePermitBookmarks } from "@/app/components/permits/PermitBookmarkProvider";
import { Bookmark } from "lucide-react"; // Add Bookmark to your lucide imports
import ItineraryEditor from "@/app/components/itinerary/ItineraryEditor";
import { normalizeItinerary } from "@/lib/itinerary";
import { buildTrekGuide } from "@/app/components/poi/trekGuide";
import type { PermitRateRow } from "@/lib/permitRates";
import RouteStats from "@/app/components/treks/RouteStats";
import ElevationProfile from "@/app/components/treks/ElevationProfile";
import GettingThereSection from "@/app/components/poi/GettingThereSection";
import AccommodationSection from "@/app/components/poi/AccommodationSection";
import SafetySection from "@/app/components/poi/SafetySection";
import {
  buildTrekSectionLinks,
  parseAccommodationData,
  parseCostsData,
  parseGettingThereData,
  parseRouteData,
  parseSafetyData,
  parseSeasonsData,
  type RouteProfilePoint,
  type TrekSectionRecord,
} from "@/lib/trekSections";



type PoiWithTrek = Poi & { trekDetail: TrekDetailRow; geo: Geo; };

function elevationMeters(value?: string | null): number | null {
  if (!value) return null;
  const match = value.replace(/,/g, "").match(/(\d{3,5})\s*m/i);
  return match ? Number(match[1]) : null;
}

function Placeholder({ label }: { label: string }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center">
      <p className="text-sm text-slate-400 italic">{label} — coming soon</p>
    </div>
  );
}

export default function TrekDetail({
  poi,
  savedCount = 0,
  reviewCount = 0,
  trekSections = [],
  photos = [],
  permitRates = [],
}: {
  poi: PoiWithTrek;
  savedCount?: number;
  reviewCount?: number;
  trekSections?: TrekSectionRecord[];
  photos?: { url: string; alt?: string | null }[];
  permitRates?: PermitRateRow[];
}) {
  const router = useRouter();
  const detail = poi.trekDetail;

  // This trek's own demo itinerary; every trek used to fall back to the same
  // hardcoded EBC plan because TrekDetail.itinerary was never read.
  const demoDays = normalizeItinerary(detail?.itinerary ?? [], {
    startDateISO: new Date().toISOString().slice(0, 10),
    defaultLocation: poi.geo?.name ?? poi.name,
  });



  /**
   * Personalize / Edit: copy this trek's demo into a brand-new plan owned by the
   * user, then open it in the editor. The trek page itself is never modified.
   */
  /**
   * Opens the editor on an unsaved copy of this trek's demo. Nothing is written
   * until the user actually changes something (then it becomes a draft) or
   * presses Save (then it becomes a saved plan).
   */
  const personalize = () => {
    router.push(`/Profile/plans/new/edit?trek=${poi.poiId}`);
  };

  const permitSlugs = Array.isArray(detail.requiredPermitSlugs) ? (detail.requiredPermitSlugs as string[]) : [];

  // Guide copy is derived from this trek's own numbers — see trekGuide.ts.
  const guide = buildTrekGuide({
    name: poi.name,
    difficulty: detail.difficulty,
    maxAltitudeM: detail.maxAltitudeM,
    durationDays: detail.durationDays,
    permitSlugs,
    bestSeasons: detail.bestSeasons,
  });

  const sectionByKey = new Map(trekSections.map((section) => [section.key, section]));
  const routeData = parseRouteData(sectionByKey.get("route")?.data);
  const gettingThere = parseGettingThereData(sectionByKey.get("getting-there")?.data);
  const accommodation = parseAccommodationData(sectionByKey.get("accommodation")?.data);
  const safetyData = parseSafetyData(sectionByKey.get("safety")?.data);
  const seasonsData = parseSeasonsData(sectionByKey.get("seasons")?.data);
  const costsData = parseCostsData(sectionByKey.get("costs")?.data);
  const itineraryProfile: RouteProfilePoint[] = demoDays
    .map((day): RouteProfilePoint | null => {
      const sleepM = elevationMeters(day.elevation);
      return sleepM === null
        ? null
        : {
            day: day.day,
            label: day.location,
            sleepM,
            acclim: /acclimat/i.test(day.title),
          };
    })
    .filter((point): point is RouteProfilePoint => point !== null);

  const elevationProfile =
    routeData && routeData.profile.length > 1 ? routeData.profile : itineraryProfile;
  const elevationHighPoint =
    routeData?.highPointM ??
    detail.highPointM ??
    (itineraryProfile.length > 0
      ? Math.max(...itineraryProfile.map((point) => point.sleepM))
      : undefined);
  const elevationHighName = routeData?.highPointName ?? detail.highPointName ?? undefined;

  const transportVerifiedAt = sectionByKey.get("getting-there")?.verifiedAt ?? null;
  const sectionLinks = buildTrekSectionLinks();

  const { isBookmarked, saveMany } = usePermitBookmarks();

  const [savedNotice, setSavedNotice] = useState<number | null>(null);
  const [nepalInfoOpen, setNepalInfoOpen] = useState(false);

  const hasTims = permitSlugs.includes("e-tims-registration");
  const hasRestrictedPermit = permitSlugs.some((slug) =>
    ["upper-mustang", "manaslu", "nar-phu-valley", "tsum-valley", "kanchenjunga"].includes(slug)
  );

  useEffect(() => {
    if (savedNotice === null) return;
    const timer = setTimeout(() => setSavedNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [savedNotice]);

  const allPermitsSaved = permitSlugs.length > 0 && permitSlugs.every((slug) => isBookmarked(slug));

  const [openWeek, setOpenWeek] = useState<string | null>(guide.training[0]?.key ?? null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-slate-100 min-h-screen pb-24 lg:pb-0">

      {/* Hero Banner */}
      <section className="bg-slate-900 text-white relative -mt-16 min-h-[464px] sm:min-h-[464px] flex flex-col justify-end pb-15 overflow-hidden">
        <TrekPhotoGallery photos={photos} name={poi.name} />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent pointer-events-none" />

        {/* Content Container - Aligned exactly like the sections below */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">

          <nav aria-label="Breadcrumb" className="mb-3 drop-shadow-md">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-300">
              <li className="hidden sm:block">
                <Link href="/" className="transition hover:text-white">Home</Link>
              </li>
              <li className="hidden sm:block" aria-hidden>/</li>
              <li>
                <Link href="/Treks" className="transition hover:text-white">Treks</Link>
              </li>
              <li aria-hidden>/</li>
              <li className="min-w-0">
                <Link
                  href={`/Tourism-g${poi.geo.geoId}-${poi.geo.slug}`}
                  className="block max-w-[10rem] truncate transition hover:text-white sm:max-w-none"
                >
                  {poi.geo.name}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li className="min-w-0">
                <span
                  aria-current="page"
                  className="block max-w-[14rem] truncate font-bold text-sky-400 sm:max-w-[24rem]"
                >
                  {poi.name}
                </span>
              </li>
            </ol>
          </nav>

          {/* Flex container pushing Title left, Heart right */}
          <div className="flex flex-row items-end justify-between gap-4 w-full">

            <div>
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight drop-shadow-lg">{poi.name}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-white drop-shadow-md">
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

            <div className="mr-2 mb-1 flex-shrink-0 origin-right scale-90 sm:scale-100">
              <WishlistButton poiId={poi.poiId} size="md" />
            </div>

          </div>
        </div>
      </section>

      {/* At-a-Glance Strip */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20 mb-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600"><Mountain className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Max Altitude</div>
              <div className="text-sm font-extrabold text-slate-900">{detail.maxAltitudeM.toLocaleString()}m</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600"><Clock className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Duration</div>
              <div className="text-sm font-extrabold text-slate-900">{detail.durationDays} Days</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600"><Compass className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Difficulty</div>
              <span className={`inline-block px-2 py-0.5 rounded text-xs font-bold border ${difficultyColor(detail.difficulty)}`}>{detail.difficulty}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600"><Home className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Stay</div>
              <div className="text-sm font-extrabold text-slate-900">{detail.accommodationType ?? "Teahouse"}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600"><ShieldCheck className="w-5 h-5" /></div>
            <div>
              <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">Permits</div>
              <div className="text-sm font-extrabold text-slate-900">{permitSlugs.length} required</div>
            </div>
          </div>
          {poi.price != null && (
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600"><Wallet className="w-5 h-5" /></div>
              <div>
                <div className="text-[11px] text-slate-500 font-medium uppercase tracking-wide">From</div>
                <div className="text-sm font-extrabold text-slate-900">${poi.price.toLocaleString()}</div>
              </div>
            </div>
          )}
        </div>
      </section>

      <TrekTOCMobile sections={sectionLinks} />

      {/* Main Content Area */}

      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-[18rem_minmax(0,1fr)] gap-3">

        {/* LEFT COLUMN: TOC & Permits (Sticky) */}
        <div className="relative z-30">
          <div className="trek-rail-cards sticky top-20 space-y-3">

            {/* Table of Contents (desktop; mobile uses the drawer bar above) */}
            <div className="hidden lg:block">
              <TrekTOC sections={sectionLinks} />
            </div>

            {/* Permits Card */}
            <div className="relative bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex min-w-0 items-center gap-1">
                  <h3 className="text-sm font-extrabold text-slate-900 whitespace-nowrap">
                    Required Permits
                  </h3>
                  <button
                    type="button"
                    onClick={() => setNepalInfoOpen((value) => !value)}
                    aria-expanded={nepalInfoOpen}
                    aria-controls="nepali-permit-info"
                    aria-label="Permit information for Nepali citizens"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <Info className="h-4 w-4" aria-hidden />
                  </button>
                </div>
                {/* Save All Button replaces the number badge */}
                <button
                  type="button"
                  onClick={() => {
                    if (allPermitsSaved) return;
                    const added = saveMany(permitSlugs);
                    if (added > 0) setSavedNotice(added);
                  }}
                  disabled={allPermitsSaved}
                  className={`flex shrink-0 items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg transition border ${
                    allPermitsSaved
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200 cursor-default"
                      : "bg-sky-50 hover:bg-sky-100 text-sky-700 border-sky-100"
                  }`}
                >
                  <Bookmark className={`w-3 h-3 ${allPermitsSaved ? "fill-emerald-600" : ""}`} />
                  {allPermitsSaved ? "All saved" : "Save All"}
                </button>
              </div>

              {nepalInfoOpen && (
                <div
                  id="permit-info"
                  role="dialog"
                  aria-label="Permit costs by nationality"
                  className="absolute left-0 top-11 z-50 w-[320px] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[11px] font-extrabold leading-4 text-slate-800">
                      Permits and cost by nationality
                    </p>
                    <button
                      type="button"
                      onClick={() => setNepalInfoOpen(false)}
                      aria-label="Close permit information"
                      className="-mr-1 -mt-1 rounded p-1 text-slate-400 hover:bg-slate-100"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </div>

                  <p className="mt-1.5 text-[11px] leading-4 text-slate-600">
                    {hasTims
                      ? "Government-set rates differ by nationality. Nepali citizens need the park and conservation permits but not TIMS; SAARC and other foreign visitors need the full set, at their respective rates."
                      : "Government-set rates differ by nationality. The permits above apply at the rate shown for your nationality."}
                  </p>

                  {permitRates.length > 0 ? (
                    <table className="mt-2 w-full table-fixed text-[10px] leading-tight">
                      <thead>
                        <tr className="text-slate-400">
                          <th className="w-[42%] text-left font-bold">Permit</th>
                          <th className="text-right font-bold">For.</th>
                          <th className="text-right font-bold">SAARC</th>
                          <th className="text-right font-bold">Nepali</th>
                        </tr>
                      </thead>
                      <tbody>
                        {permitRates.map((permit) => (
                          <tr key={permit.slug} className="border-t border-slate-100 align-top">
                            <td className="py-1 pr-1 font-semibold text-slate-700">
                              <span className="line-clamp-2">{permit.name}</span>
                            </td>
                            {(["foreigner", "saarc", "nepali"] as const).map((tier) => {
                              const isNotRequired = permit.required[tier] === false;
                              const rate = permit.rates[tier];
                              return (
                                <td key={tier} className="py-1 pl-1 text-right text-slate-600">
                                  {isNotRequired ? (
                                    <span className="text-slate-400">Not required</span>
                                  ) : (
                                    rate ?? ""
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="mt-2 text-[11px] text-slate-500">
                      Permit costs for these permits aren&apos;t listed yet.
                    </p>
                  )}

                  <p className="mt-2 text-[10px] leading-4 text-slate-400">
                    Blank = cost not listed for that tier.
                    <br />
                    SAARC = AF, BD, BT, IN, MV, PK, LK.
                  </p>

                  <Link
                    href="/Nepal-Permits"
                    className="mt-1 inline-block text-[11px] font-bold text-sky-600 hover:text-sky-700"
                  >
                    Read the permit guide →
                  </Link>
                </div>
              )}

              {permitSlugs.length > 0 ? (
                <ul className="space-y-2">
                  {permitSlugs.map((slug) => (
                    <li key={slug} className="relative group">

                      {/* The visible list item (with bookmark button) */}
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/Nepal-Permits`}
                          className="flex-1 block px-2.5 py-2 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 transition"
                        >
                          <span className="flex items-center gap-1.5 text-[11px] font-bold leading-tight text-slate-800 capitalize">
                            <span className="line-clamp-2">{slug.replace(/-/g, ' ')}</span>
                            {isBookmarked(slug) && (
                              <span className="shrink-0 rounded bg-emerald-50 px-1 py-0.5 text-[9px] font-bold text-emerald-700">
                                ✓ Saved
                              </span>
                            )}
                          </span>
                        </Link>
                        <PermitBookmarkButton permitId={slug} />
                      </div>

                      {/* The Hover Popover */}
                      <div className="absolute left-0 top-full mt-1 w-full bg-white rounded-xl shadow-xl border border-slate-200 p-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                        <h4 className="text-sm font-extrabold text-slate-900 capitalize mb-2">
                          {slug.replace(/-/g, ' ')}
                        </h4>
                        <p className="text-[11px] text-slate-500 mb-3 line-clamp-3">
                          Required permit for this trek. Click to read full details, costs, and where to get it.
                        </p>
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/Nepal-Permits`}
                            className="flex-1 text-center bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-1.5 rounded-lg transition"
                          >
                            Read Permit
                          </Link>
                          {/* Pass showTooltip={false} here so we don't get the double tooltip */}
                          <PermitBookmarkButton permitId={slug} showTooltip={false} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500">No special permits required.</p>
              )}

              {savedNotice !== null && (
                <div
                  role="status"
                  className="mt-3 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden />
                  {savedNotice} permit{ savedNotice === 1 ? "" : "s" } saved
                </div>
              )}

              <Link href="/Nepal-Permits" className="mt-3 block text-center text-[11px] font-bold text-sky-600 hover:text-sky-700">
                View all Nepal permits →
              </Link>
            </div>

            {/* AI Card */}
            <div className="keep-card bg-gradient-to-br from-sky-500 to-sky-600 rounded-2xl p-5 text-white shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4" />
                <h3 className="text-sm font-extrabold uppercase tracking-wide">Plan this trek</h3>
              </div>
              <p className="text-xs text-sky-50 leading-relaxed">
                AI-powered day-by-day itinerary tailored to your dates, fitness, and budget — open it in the editor and make it yours.
              </p>
              <button
                type="button"
                onClick={personalize}
                className="mt-3 w-full py-2 rounded-xl bg-white/20 text-white text-xs font-bold backdrop-blur-sm border border-white/20 hover:bg-white/30 active:scale-[0.99] transition"
              >
                Build my itinerary
              </button>
            </div>

          </div>
        </div>


        {/* RIGHT COLUMN: Main Content */}
        <div className="trek-sections relative z-0 min-w-0 space-y-3">

          {/* 1. Overview */}
          <div id="overview" className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 shadow-sm">
            <h2 className="text-xl font-extrabold text-slate-900 mb-2">Trek Overview</h2>
            {poi.description ? (
              <ReadMore className="text-sm leading-6 text-slate-600 whitespace-pre-line">
                {poi.description}
              </ReadMore>
            ) : (
              <Placeholder label="Overview" />
            )}
          </div>

          {/* 2. Route Summary & Elevation */}
          <div id="route" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
            <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
              <Route className="w-5 h-5 text-sky-600" /> Route Summary
              {elevationProfile.length > 1 ? " & Elevation" : ""}
            </h2>

            <div className="mb-4">
              <RouteStats
                route={routeData}
                fallback={{
                  startPoint: detail.startPoint,
                  endPoint: detail.endPoint,
                  distanceKm: detail.distanceKm,
                  maxAltitudeM: detail.maxAltitudeM,
                  startAltitudeM: detail.startAltitudeM,
                  endAltitudeM: detail.endAltitudeM,
                  highPointName: detail.highPointName,
                  highPointM: detail.highPointM,
                  destinationName: detail.destinationName,
                  destinationM: detail.destinationM,
                  routeType: detail.routeType,
                }}
              />
            </div>

            {detail.routeSummary ? (
              <ReadMore className="text-sm leading-6 text-slate-600 whitespace-pre-line">
                {detail.routeSummary}
              </ReadMore>
            ) : (
              <p className="text-sm text-slate-500">No route notes have been written for this trek yet.</p>
            )}

            {elevationProfile.length > 1 && (
              <ElevationProfile
                points={elevationProfile}
                highPointM={elevationHighPoint}
                highPointName={elevationHighName}
              />
            )}
          </div>

          {/* 3. Best Time & Weather */}
          <SeasonsSection data={seasonsData} />

          {/* 5. Day-by-Day Itinerary */}
          <div id="itinerary" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm relative group">

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-extrabold text-slate-900">Day-by-Day Itinerary</h2>
                {demoDays.length > 0 && (
                  <p className="text-sm text-slate-500 mt-1">
                    Curated plan for this trek. Personalize it to get your own editable copy.
                  </p>
                )}
              </div>
              {demoDays.length > 0 && (
                <button
                  onClick={personalize}
                  className="group relative inline-flex shrink-0 items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/30 transition-all duration-100 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-sky-500/40 active:translate-y-0 active:scale-[0.98] disabled:opacity-70"
                >
                  <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shine" />
                  <Sparkles className="w-4 h-4" /> Personalize
                </button>
              )}
            </div>

            {demoDays.length > 0 && <ItineraryEditor initialData={demoDays} showEdit={false} />}
          </div>

          <GettingThereSection data={gettingThere} verifiedAt={transportVerifiedAt} />

          {/* 6. GUIDE: Costs & Budget */}
          <div id="costs" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-sky-600" /> Costs & Budget
            </h2>

            {poi.price != null ? (
              <>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-slate-500">From</div>
                    <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                      <span className="text-3xl font-black text-sky-600">${poi.price.toLocaleString()}</span>
                      <span className="text-xs font-semibold text-slate-500">per person</span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {detail.durationDays} days · {detail.accommodationType ?? "teahouse"} itinerary
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-right">
                    <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Daily average</div>
                    <div className="text-lg font-black text-slate-900">
                      ≈ ${Math.round(poi.price / Math.max(detail.durationDays, 1)).toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-500">per day on the trail</div>
                  </div>
                </div>

                {costsData ? (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-700">
                        What&apos;s included
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {costsData.included.length > 0 ? (
                          costsData.included.map((item) => (
                            <li key={item} className="flex gap-2">
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
                              <span>{item}</span>
                            </li>
                          ))
                        ) : (
                          <li className="text-slate-400">Yet to be added.</li>
                        )}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4">
                      <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-slate-700">
                        What&apos;s extra
                      </h3>
                      <ul className="space-y-1.5 text-xs text-slate-600">
                        {costsData.excluded.length > 0 ? (
                          costsData.excluded.map((item) => (
                            <li key={item} className="flex gap-2">
                              <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
                              <span>{item}</span>
                            </li>
                          ))
                        ) : (
                          <li className="text-slate-400">Yet to be added.</li>
                        )}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <p className="mt-4 text-xs text-slate-400">Inclusions yet to be added.</p>
                )}
              </>
            ) : (
              <p className="text-sm text-slate-600">
                Pricing for this trek isn&apos;t published yet. Ask the planner for a costed outline of your dates.
              </p>
            )}

            <p className="mt-4 text-xs text-slate-500 leading-relaxed">
              Indicative land cost for a standard {detail.accommodationType ?? "teahouse"} itinerary of this length. Visa fees,
              tips and personal spending are not included. Government permit fees are set separately and change periodically —{" "}
              <Link href="/Nepal-Permits" className="font-bold text-sky-600 hover:text-sky-700">
                check current permit fees →
              </Link>
            </p>
          </div>

          {/* 7. GUIDE: Difficulty & Training */}
          <div id="training" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-sky-600" /> Difficulty & Training
            </h2>
            <p className="text-sm text-slate-600 mb-4">
              Difficulty:{" "}
              <span className="font-bold text-slate-900">{guide.score}/10</span>.
              {" "}{detail.difficultyNote ?? guide.scoreRationale}
            </p>
            <p className="mb-3 text-[11px] text-slate-400">
              Generated from this trek&apos;s difficulty, duration and altitude.
            </p>
            <div className="space-y-3">
              {guide.training.map((block) => (
                <div key={block.key} className="border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setOpenWeek(openWeek === block.key ? null : block.key)}
                    className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 font-bold text-sm text-slate-900"
                  >
                    {block.title}
                    {openWeek === block.key ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {openWeek === block.key && (
                    <div className="p-4 border-t border-slate-200 text-sm text-slate-600 bg-white space-y-2">
                      {block.points.map((point) => (
                        <p key={point.label}>
                          <strong>{point.label}</strong> {point.text}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 8. GUIDE: Packing & Gear */}
          <div id="packing" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
              <Backpack className="w-5 h-5 text-sky-600" /> Packing & Gear
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h4 className="font-bold text-slate-900 mb-2 text-sm">Clothing</h4>
                <ul className="text-xs text-slate-600 space-y-1">
                  {guide.packing.clothing.map((item) => (
                    <li key={item}>✓ {item}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h4 className="font-bold text-slate-900 mb-2 text-sm">Equipment</h4>
                <ul className="text-xs text-slate-600 space-y-1">
                  {guide.packing.equipment.map((item) => (
                    <li key={item}>✓ {item}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {detail.accommodationType?.toLowerCase().includes("camp") ? (
                <>
                  Teahouse sections serve dal bhat, noodle soup, pasta and eggs; on camping sections your crew cooks for
                  you. Vegetarian food is easy to arrange, but the menu shortens and prices rise the higher you go. On a{" "}
                  {detail.durationDays}-day trek, carry snacks you actually like for the long days. Gear can be rented or
                  bought in Thamel, Kathmandu before you head to {detail.startPoint}.
                </>
              ) : (
                <>
                  Teahouse kitchens serve dal bhat, noodle soup, pasta and eggs — vegetarian food is easy to find, but the
                  menu shortens and prices rise the higher you sleep. On a {detail.durationDays}-day trek, carry snacks you
                  actually like for the long days. Gear can be rented or bought in Thamel, Kathmandu before you head to{" "}
                  {detail.startPoint}.
                </>
              )}
            </p>
          </div>

          <AccommodationSection data={accommodation} />

          {/* 9. GUIDE: Safety, Insurance & Emergency */}
          <SafetySection data={safetyData} derived={guide.safety} />
          {/* 10. GUIDE: FAQs */}
          <div id="faqs" className="p-5 sm:p-6">
            <h2 className="text-xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-sky-600" /> Logistics & FAQs
            </h2>
            <div className="space-y-2">
              {guide.faqs.map((faq, idx) => (
                <div key={idx} className="border border-slate-200 rounded-xl overflow-hidden">
                  <button onClick={() => setOpenFaq(openFaq === idx ? null : idx)} className="w-full flex items-center justify-between p-3 bg-slate-50 hover:bg-slate-100 text-left font-bold text-sm text-slate-900">
                    {faq.q}
                    {openFaq === idx ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {openFaq === idx && (
                    <div className="p-3 border-t border-slate-200 text-sm text-slate-600 bg-white">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom action strip */}
          <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 shadow-sm">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
              <TrekFeedback poiId={poi.poiId} />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 sm:ml-auto">
                <SaveTrekButton poiId={poi.poiId} />
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3.5 w-3.5 text-rose-500" aria-hidden />
                  {savedCount.toLocaleString()} saved
                </span>
                {poi.rating !== null && (
                  <span className="inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
                    <span className="font-bold text-slate-700">{poi.rating.toFixed(1)}</span>
                    {reviewCount > 0 && (
                      <span className="text-slate-400">
                        · {reviewCount} review{reviewCount === 1 ? "" : "s"}
                      </span>
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>


        </div>

      </div>

      {/* Sticky wishlist heart (mobile) */}
      <div className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 lg:hidden">
        <WishlistButton poiId={poi.poiId} size="lg" />
      </div>

    </div>
  );
}
