"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mountain, Clock, Compass, Home, Star, MapPin, MapPinned, Route, ShieldCheck, Sparkles,
  Wallet, Dumbbell, Backpack, ShieldAlert, HelpCircle, ChevronDown, ChevronUp, AlertTriangle, Edit2
} from "lucide-react";
import WishlistButton from "@/app/components/wishlist/WishlistButton";
import { difficultyColor } from "@/app/components/treks/constants";
import TrekPhotoGallery from "@/app/components/poi/TrekPhotoGallery";
import SeasonSelector from "@/app/components/treks/SeasonSelector";
import type { Poi, TrekDetail as TrekDetailRow, Geo } from "@prisma/client";
import PermitBookmarkButton from "@/app/components/permits/PermitBookmarkButton";
import TrekTOC from "@/app/components/treks/TrekTOC";
import { usePermitBookmarks } from "@/app/components/permits/PermitBookmarkProvider";
import { Bookmark } from "lucide-react"; // Add Bookmark to your lucide imports
import ItineraryEditor from "@/app/components/itinerary/ItineraryEditor";
import { EBC_ITINERARY, addDays } from "@/app/data/ebc-itinerary";
import { normalizeItinerary } from "@/lib/itinerary";



type PoiWithTrek = Poi & { trekDetail: TrekDetailRow; geo: Geo; };

function Placeholder({ label }: { label: string }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center">
      <p className="text-sm text-slate-400 italic">{label} — coming soon</p>
    </div>
  );
}

export default function TrekDetail({ poi }: { poi: PoiWithTrek }) {
  const router = useRouter();
  const detail = poi.trekDetail;

  // This trek's own demo itinerary; every trek used to fall back to the same
  // hardcoded EBC plan because TrekDetail.itinerary was never read.
  const demoDays = (() => {
    const normalized = normalizeItinerary(detail?.itinerary ?? [], {
      startDateISO: new Date().toISOString().slice(0, 10),
      defaultLocation: poi.geo?.name ?? poi.name,
    });
    return normalized.length > 0 ? normalized : EBC_ITINERARY;
  })();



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

  const [openWeek, setOpenWeek] = useState<string | null>("w1");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { toggleBookmark } = usePermitBookmarks();

  // Hardcoded FAQs for now
  const faqs = [
    { q: "Can I drink tap water?", a: "No. Drink boiled water or use purification tablets." },
    { q: "How cold does it get?", a: "Namche: -5°C to 15°C. Gorakshep: -20°C to 5°C." },
    { q: "Can I rent gear?", a: "Yes. Thamel has dozens of rental shops." },
  ];

  return (
    <div className="bg-slate-100 min-h-screen pb-16">

      {/* Hero Banner */}
      <section className="bg-slate-900 text-white relative min-h-[400px] sm:min-h-[400px] flex flex-col justify-end pb-15 overflow-hidden">
        <TrekPhotoGallery slug={poi.slug} name={poi.name} />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/40 to-transparent pointer-events-none" />

        {/* Content Container - Aligned exactly like the sections below */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8">

          <div className="flex items-center gap-2 text-xs text-slate-300 font-medium mb-3 drop-shadow-md">
            <Link href="/" className="hover:text-white transition">Home</Link>
            <span>/</span>
            <Link href="/Treks" className="hover:text-white transition">Treks</Link>
            <span>/</span>
            <span className="text-sky-400 font-bold">{poi.geo.name}</span>
          </div>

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

            <div className="flex-shrink-0 mb-1">
              <WishlistButton poiId={poi.poiId} size="lg" />
            </div>

          </div>
        </div>
      </section>

      {/* At-a-Glance Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-20 mb-8">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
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
        </div>
      </section>

      {/* Main Content Area */}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 grid grid-cols-1 lg:grid-cols-4 gap-3">

        {/* LEFT COLUMN: TOC & Permits (Sticky) */}
        <div className="lg:col-span-1">
          <div className="sticky top-20 space-y-3">

            {/* Table of Contents */}
            <TrekTOC />

            {/* Permits Card */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-extrabold text-slate-900">
                  Required Permits
                </h3>
                {/* Save All Button replaces the number badge */}
                <button
                  onClick={() => {
                    // This will loop through all permits and save them
                    permitSlugs.forEach(slug => toggleBookmark(slug));
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-bold rounded-lg transition border border-sky-100"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  Save All
                </button>
              </div>

              {permitSlugs.length > 0 ? (
                <ul className="space-y-2">
                  {permitSlugs.map((slug) => (
                    <li key={slug} className="relative group">

                      {/* The visible list item (with bookmark button) */}
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/Nepal-Permits`}
                          className="flex-1 block p-3 rounded-xl border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 transition"
                        >
                          <span className="text-xs font-bold text-slate-800 capitalize line-clamp-1">
                            {slug.replace(/-/g, ' ')}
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

              <Link href="/Nepal-Permits" className="mt-4 block text-center text-xs font-bold text-sky-600 hover:text-sky-700">
                View all Nepal permits →
              </Link>
            </div>

            {/* AI Card */}
            <div className="bg-gradient-to-br from-sky-500 to-sky-600 rounded-2xl p-5 text-white shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles className="w-4 h-4" />
                <h3 className="text-sm font-extrabold uppercase tracking-wide">Plan this trek</h3>
              </div>
              <p className="text-xs text-sky-50 leading-relaxed">AI-powered day-by-day itinerary tailored to your dates, fitness, and budget — coming soon.</p>
              <button type="button" disabled className="mt-3 w-full py-2 rounded-xl bg-white/20 text-white text-xs font-bold cursor-not-allowed">Coming soon</button>
            </div>

          </div>
        </div>


        {/* RIGHT COLUMN: Main Content (75%) */}
        <div className="lg:col-span-3 space-y-3">

          {/* 1. Overview */}
          <div id="overview" className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-sm">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-3">Trek Overview</h2>
            {poi.description ? (
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">{poi.description}</p>
            ) : (
              <Placeholder label="Overview" />
            )}
          </div>

          {/* 2. Start & End */}
          <div id="start-end" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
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
              <p className="mt-3 text-xs text-slate-500">Total distance approx. <span className="font-bold text-slate-700">{detail.distanceKm} km</span></p>
            )}
          </div>

          {/* 3. Season Selector */}
          <div id="seasons" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <SeasonSelector />
          </div>

          {/* 4. Route Summary */}
          <div id="route" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-3 flex items-center gap-2">
              <Route className="w-5 h-5 text-sky-600" /> Route Summary
            </h2>
            {detail.routeSummary ? (
              <p className="text-slate-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">{detail.routeSummary}</p>
            ) : (
              <Placeholder label="Route summary" />
            )}
          </div>

          {/* 5. Day-by-Day Itinerary */}
          <div id="itinerary" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm relative group">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-extrabold text-slate-900">Day-by-Day Itinerary</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Curated plan for this trek. Personalize it to get your own editable copy.
                </p>
              </div>
              <button
                onClick={personalize}
                className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-sky-500/30 transition-all duration-100 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-sky-500/40 active:translate-y-0 active:scale-[0.98] disabled:opacity-70"
              >
                {/* flash that travels left <-> right, continuously */}
                <span className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shine" />
                <Sparkles className="w-4 h-4" /> Personalize
              </button>
            </div>

            <ItineraryEditor initialData={demoDays} showEdit={false} />
          </div>

          {/* 6. GUIDE: Costs & Budget */}
          <div id="costs" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-sky-600" /> Costs & Budget
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                <div className="font-bold text-slate-900 mb-1 text-sm">Budget</div>
                <div className="text-xl font-black text-sky-600 mb-2">$1,200 - $1,500</div>
              </div>
              <div className="border-2 border-sky-500 rounded-xl p-4 bg-sky-50 relative">
                <div className="absolute top-0 right-0 bg-sky-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-bl-lg">POPULAR</div>
                <div className="font-bold text-slate-900 mb-1 text-sm">Standard</div>
                <div className="text-xl font-black text-sky-600 mb-2">$1,500 - $2,200</div>
              </div>
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50">
                <div className="font-bold text-slate-900 mb-1 text-sm">Luxury</div>
                <div className="text-xl font-black text-sky-600 mb-2">$2,400 - $5,000</div>
              </div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
              <h4 className="font-bold text-amber-900 mb-2 flex items-center gap-2 text-sm"><AlertTriangle className="w-4 h-4" /> Hidden Costs</h4>
              <ul className="text-xs text-amber-800 grid grid-cols-2 gap-1">
                <li>• Visa: $50</li>
                <li>• Insurance: $150-250</li>
                <li>• Tips: $150-200</li>
                <li>• Showers/WiFi: $120-190</li>
              </ul>
            </div>
          </div>

          {/* 7. GUIDE: Difficulty & Training */}
          <div id="training" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-sky-600" /> Difficulty & Training
            </h2>
            <p className="text-sm text-slate-600 mb-4">Difficulty: <span className="font-bold text-slate-900">7/10</span>. Altitude is the main enemy.</p>
            <div className="space-y-3">
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <button onClick={() => setOpenWeek(openWeek === "w1" ? null : "w1")} className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 font-bold text-sm text-slate-900">
                  Weeks 1-4: Base Building
                  {openWeek === "w1" ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openWeek === "w1" && (
                  <div className="p-4 border-t border-slate-200 text-sm text-slate-600 bg-white space-y-2">
                    <p><strong>Cardio:</strong> Long hikes (3-4 hrs), stair climbing with weighted pack.</p>
                    <p><strong>Strength:</strong> Lunges, squats, step-ups, calf raises.</p>
                  </div>
                )}
              </div>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <button onClick={() => setOpenWeek(openWeek === "w2" ? null : "w2")} className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 font-bold text-sm text-slate-900">
                  Weeks 5-8: Trek-Specific
                  {openWeek === "w2" ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {openWeek === "w2" && (
                  <div className="p-4 border-t border-slate-200 text-sm text-slate-600 bg-white space-y-2">
                    <p><strong>Long Hikes:</strong> 5-7 hours with 8-10kg pack, 700-900m gain.</p>
                    <p><strong>Back-to-Back:</strong> Hike Saturday and Sunday.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 8. GUIDE: Packing & Food */}
          <div id="packing" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <Backpack className="w-5 h-5 text-sky-600" /> Packing & Food
            </h2>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h4 className="font-bold text-slate-900 mb-2 text-sm">Clothing</h4>
                <ul className="text-xs text-slate-600 space-y-1">
                  <li>✓ Merino wool layers</li>
                  <li>✓ Down jacket (ESSENTIAL)</li>
                  <li>✓ Waterproof boots</li>
                </ul>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h4 className="font-bold text-slate-900 mb-2 text-sm">Equipment</h4>
                <ul className="text-xs text-slate-600 space-y-1">
                  <li>✓ Sleeping bag (-15°C)</li>
                  <li>✓ Trekking poles</li>
                  <li>✓ Water bottles</li>
                </ul>
              </div>
            </div>
          </div>

          {/* 9. GUIDE: Safety & Altitude */}
          <div id="safety" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-sky-600" /> Safety & Altitude
            </h2>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
              <p className="text-sm text-amber-900 font-bold">75% of EBC trekkers get mild altitude sickness.</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-xl p-4">
                <h4 className="font-bold text-slate-900 mb-2 text-sm">Symptoms</h4>
                <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                  <li>Mild: Headache, fatigue</li>
                  <li>Severe: Confusion</li>
                </ul>
              </div>
              <div className="border border-slate-200 rounded-xl p-4">
                <h4 className="font-bold text-slate-900 mb-2 text-sm">Treatment</h4>
                <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                  <li>Mild: Rest, hydrate</li>
                  <li>Severe: DESCEND</li>
                </ul>
              </div>
            </div>
          </div>

          {/* 10. GUIDE: FAQs */}
          <div id="faqs" className="p-5 sm:p-6">
            <h2 className="text-2xl font-extrabold text-slate-900 mb-4 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-sky-600" /> Logistics & FAQs
            </h2>
            <div className="space-y-2">
              {faqs.map((faq, idx) => (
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


        </div>

      </div>

    </div>
  );
}
