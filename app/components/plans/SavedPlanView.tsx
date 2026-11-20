"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Mountain, Clock, Maximize2, X, Pencil, MapPin, Bed, Utensils, Plane, Bus, Car, Bike, Route, StickyNote } from "lucide-react";
import { mapboxThumb } from "@/lib/stopImage";

function blockIconFor(type: string, mode?: string) {
  if (type === "transport") {
    if (mode === "plane") return <Plane className="w-3 h-3" />;
    if (mode === "bus") return <Bus className="w-3 h-3" />;
    if (mode === "car") return <Car className="w-3 h-3" />;
    if (mode === "bike") return <Bike className="w-3 h-3" />;
    return <Route className="w-3 h-3" />;
  }
  if (type === "stay") return <Bed className="w-3 h-3" />;
  if (type === "food") return <Utensils className="w-3 h-3" />;
  if (type === "place") return <MapPin className="w-3 h-3" />;
  return <StickyNote className="w-3 h-3" />;
}
import PlanCover from "@/app/components/plans/PlanCover";
import DayThumb from "@/app/components/plans/DayThumb";
import { imageForDay, type CoverInput } from "@/lib/planCover";
import { groupDaysByLocation, dayMarkerElement, blockMarkerElement, blocksWithCoords, popupContent } from "@/app/components/plans/dayMarkers";

type DayPlan = {
  day: number;
  dateISO?: string;
  id?: string;
  title: string;
  desc: string;
  alt?: string;
  elevation?: string;
  time?: string;
  location?: string;
  lat: number;
  lng: number;
  blocks?: { id?: string; type: string; title: string; address?: string; mode?: string; desc?: string; image?: string; lat?: number; lng?: number }[];
};

/**
 * Section 1 (left): cover, trip name, day chips, day cards.
 * Section 2 (right): the map, full height.
 */

export default function SavedPlanView({
  itinerary,
  title,
  planId,
  coverImage,
  savedOn,
}: {
  itinerary: DayPlan[];
  title: string;
  planId: string;
  coverImage: string;
  savedOn?: string;
}) {
  const [activeDay, setActiveDay] = useState<number | "all">("all");
  const [mapExpanded, setMapExpanded] = useState(false);

  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  const coverInput: CoverInput = {
    title,
    dayText: itinerary.map((d) => `${d.title} ${d.location ?? ""}`).join(" "),
  };

  // Map Init
  useEffect(() => {
    if (map.current || !mapContainer.current) return;
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/outdoors-v12",
      center: [84.124, 28.3949],
      zoom: 7,
      attributionControl: false,
    });
  }, []);

  // Pins
  useEffect(() => {
    if (!map.current || itinerary.length === 0) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const bounds = new mapboxgl.LngLatBounds();

    // Stops inside each day (food/stay/place) as small amber dots, under the pins
    const activeDayObj = activeDay === "all" ? null : itinerary.find((d) => d.day === activeDay);
    blocksWithCoords(activeDay === "all" ? itinerary : activeDayObj ? [activeDayObj] : []).forEach((b) => {
      const el = blockMarkerElement(b.title, activeDay !== "all");
      const popup = new mapboxgl.Popup({ offset: 10, closeButton: false }).setDOMContent(popupContent(b.title, b.address));
      const m = new mapboxgl.Marker({ element: el })
        .setLngLat([b.lng, b.lat])
        .setPopup(popup)
        .addTo(map.current!);
      markersRef.current.push(m);
    });

    groupDaysByLocation(itinerary).forEach((group) => {
      const isActive = activeDay !== "all" && group.days.includes(activeDay as number);
      const el = dayMarkerElement(group.days, isActive);

      const dayInfo = itinerary.find((d) => group.days.includes(d.day));
      const label = dayInfo?.location || dayInfo?.title || "";

      // Tapping a pin tells you what it is — hover alone doesn't exist on phones
      el.addEventListener("click", () => setActiveDay(group.days[0]));
      const popup = new mapboxgl.Popup({ offset: 16, closeButton: false }).setDOMContent(popupContent(`Day ${group.days.join(", ")}`, label));

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([group.lng, group.lat])
        .setPopup(popup)
        .addTo(map.current!);
      markersRef.current.push(marker);
      bounds.extend([group.lng, group.lat]);
    });

    if (activeDay === "all") {
      map.current.fitBounds(bounds, { padding: 50, maxZoom: 10 });
    } else {
      const day = itinerary.find((d) => d.day === activeDay);
      if (day) map.current.flyTo({ center: [day.lng, day.lat], zoom: 11, duration: 1000 });
    }
  }, [itinerary, activeDay]);

  useEffect(() => {
    if (map.current) setTimeout(() => map.current?.resize(), 300);
  }, [mapExpanded]);

  const displayedDays = activeDay === "all" ? itinerary : itinerary.filter((d) => d.day === activeDay);

  return (
    <div className="flex flex-col lg:flex-row lg:gap-6 lg:items-start">
      {/* ── SECTION 1: trip, days ── */}
      <div className={`w-full lg:w-[54%] min-w-0 ${mapExpanded ? "lg:hidden" : ""}`}>
        {/* Header */}
        <div className="flex items-start gap-3 sm:gap-4">
          <PlanCover
            src={coverImage}
            alt={title}
            className="w-28 h-28 sm:w-36 sm:h-40"
            rounded="rounded-2xl"
          />

          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-xl font-bold text-slate-700 leading-tight truncate">{title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> Nepal · {itinerary.length} days
              </span>
              {savedOn && <span className="hidden sm:inline">Saved {savedOn}</span>}
            </div>

            <Link
              href={`/Profile/plans/${planId}/edit`}
              className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold rounded-md transition"
            >
              <Pencil className="w-3 h-3" /> Edit itinerary
            </Link>
          </div>
        </div>

        {/* Day chips */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => setActiveDay("all")}
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap transition ${activeDay === "all" ? "bg-slate-900 text-white" : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-50"}`}
          >
            All Days
          </button>
          {itinerary.map((day) => (
            <button
              key={day.id ?? day.day}
              onClick={() => setActiveDay(day.day)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap transition ${activeDay === day.day ? "bg-sky-600 text-white" : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-50"}`}
            >
              Day {day.day}
            </button>
          ))}
        </div>

        {/* Day cards — compact, description clamped */}
        <div className="mt-2 space-y-2.5">
          {displayedDays.map((day) => (
            <div
              key={day.id ?? day.day}
              className="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 flex gap-3 hover:shadow-sm transition"
            >
              <DayThumb
                lat={day.lat}
                lng={day.lng}
                fallback={imageForDay({ ...coverInput, lat: day.lat, lng: day.lng }, day.id ?? String(day.day))}
                alt={day.title}
                className="w-16 h-16 sm:w-20 sm:h-20"
                rounded="rounded-lg"
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
                  <span>Day {day.day}</span>
                  {day.time && (
                    <>
                      <span className="text-slate-300">•</span>
                      <span className="flex items-center gap-1 font-semibold">
                        <Clock className="w-3 h-3" /> {day.time}
                      </span>
                    </>
                  )}
                </div>

                <h3 className="text-sm font-bold text-slate-900 leading-snug truncate">{day.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2 mt-0.5">{day.desc}</p>

                {!!day.blocks?.length && (
                  <ul className="mt-2 space-y-1">
                    {day.blocks.slice(0, 6).map((b, i) => {
                      const thumb =
                        (b as any).image && String((b as any).image).startsWith("http")
                          ? (b as any).image
                          : typeof (b as any).lat === "number" && typeof (b as any).lng === "number"
                            ? mapboxThumb((b as any).lat, (b as any).lng, 160, 120)
                            : null;
                      return (
                        <li key={(b as any).id ?? `${b.title}-${i}`} className="flex items-center gap-2 rounded-lg border border-slate-100 bg-white px-2 py-1.5">
                          {thumb ? (
                            <img src={thumb} alt={b.title} loading="lazy" className="w-9 h-9 shrink-0 rounded-md object-cover bg-slate-100" />
                          ) : (
                            <span className="w-9 h-9 shrink-0 rounded-md bg-slate-100 flex items-center justify-center text-slate-400">
                              {blockIconFor(b.type, (b as any).mode)}
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block text-[11px] font-semibold text-slate-800 truncate">{b.title}</span>
                            {(b as any).address && (
                              <span className="block text-[10px] text-slate-500 truncate">{(b as any).address}</span>
                            )}
                          </span>
                          <span className="shrink-0 text-slate-300">{blockIconFor(b.type, (b as any).mode)}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {(day.elevation || day.alt) && (
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    <Mountain className="w-3 h-3" /> {day.elevation || day.alt}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── SECTION 2: map, full height ── */}
      <div
        className={
          mapExpanded
            ? "fixed inset-0 z-[90] bg-white"
            : "mt-4 lg:mt-0 lg:w-[46%] lg:sticky lg:top-20 h-[300px] lg:h-[calc(100dvh-7rem)]"
        }
      >
        <div className="relative w-full h-full overflow-hidden border border-slate-200 bg-slate-100 lg:rounded-2xl shadow-sm">
          <div ref={mapContainer} className="w-full h-full" />
          <button
            onClick={() => setMapExpanded(!mapExpanded)}
            aria-label={mapExpanded ? "Close map" : "Expand map"}
            className="absolute top-3 left-3 z-30 bg-white p-2 rounded-lg shadow border border-slate-200 hover:bg-slate-50 text-slate-700 transition"
          >
            {mapExpanded ? <X className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Expanded map: day cards you can scroll and tap to move the pins */}
          {mapExpanded && (
            <div className="absolute bottom-4 left-0 right-0 z-30 overflow-x-auto no-scrollbar flex items-center gap-2 px-4 pb-2">
              {itinerary.map((day) => (
                <button
                  key={day.id ?? day.day}
                  onClick={() => setActiveDay(day.day)}
                  className={`shrink-0 w-[220px] rounded-xl border p-3 text-left shadow-lg transition ${activeDay === day.day ? "bg-sky-50 border-sky-500" : "bg-white border-slate-200 hover:bg-slate-50"}`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${activeDay === day.day ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"}`}>
                      Day {day.day}
                    </span>
                    {(day.elevation || day.alt) && (
                      <span className="text-[10px] font-bold text-slate-400">{day.elevation || day.alt}</span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-slate-900 line-clamp-1">{day.title}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
