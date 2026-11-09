"use client";

import { useState, useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Mountain, Maximize2, Minimize2 } from "lucide-react";

type DayPlan = {
  day: number;
  title: string;
  desc: string;
  alt: string;
  time: string;
  lat: number;
  lng: number;
};

export default function SavedPlanView({ itinerary }: { itinerary: DayPlan[] }) {
  const [activeDay, setActiveDay] = useState<number | "all">("all");
  const [mapExpanded, setMapExpanded] = useState(false);
  
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  // Map Init
  useEffect(() => {
    if (map.current || !mapContainer.current) return;
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/outdoors-v12",
      center: [84.1240, 28.3949],
      zoom: 7,
      attributionControl: false,
    });
  }, []);

  // Pins
  useEffect(() => {
    if (!map.current || itinerary.length === 0) return;
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    const bounds = new mapboxgl.LngLatBounds();

    itinerary.forEach((day) => {
      const isActive = activeDay === day.day;
      const color = isActive || activeDay === "all" ? "#0284c7" : "#64748b"; 
      const marker = new mapboxgl.Marker({ color, scale: isActive ? 1.3 : 1 })
        .setLngLat([day.lng, day.lat])
        .addTo(map.current!);
      markersRef.current.push(marker);
      bounds.extend([day.lng, day.lat]);
    });

    if (activeDay === "all") {
      map.current.fitBounds(bounds, { padding: 50, maxZoom: 10 });
    } else {
      const day = itinerary.find(d => d.day === activeDay);
      if (day) map.current.flyTo({ center: [day.lng, day.lat], zoom: 11, duration: 1000 });
    }
  }, [itinerary, activeDay]);

  useEffect(() => {
    if (map.current) setTimeout(() => map.current?.resize(), 300);
  }, [mapExpanded]);

  const displayedDays = activeDay === "all" ? itinerary : itinerary.filter(d => d.day === activeDay);

  return (
    <>
      <div className="bg-white border-b border-slate-200 flex-shrink-0 z-30 mb-6 rounded-2xl shadow-sm">
        <div className="px-6 pb-3 pt-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button onClick={() => setActiveDay("all")} className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${activeDay === "all" ? "bg-slate-900 text-white" : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-50"}`}>All Days</button>
          {itinerary.map(day => (
            <button key={day.day} onClick={() => setActiveDay(day.day)} className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${activeDay === day.day ? "bg-sky-600 text-white" : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-50"}`}>Day {day.day}</button>
          ))}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row overflow-hidden relative gap-6 h-[700px]">
        <div className={`flex-1 min-w-0 overflow-y-auto space-y-6 ${mapExpanded ? 'lg:hidden' : ''}`}>
          {displayedDays.map((day) => (
            <div key={day.day} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row gap-5 hover:shadow-md transition">
              <div className="w-full sm:w-[200px] h-[140px] rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
                <img src={`https://source.unsplash.com/random/400x300/?nepal,mountain&sig=${day.day}`} alt={day.title} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 flex flex-col justify-center">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-bold text-slate-400">Day {day.day}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-sm font-medium text-slate-500">{day.time}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{day.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">{day.desc}</p>
                <div className="flex items-center gap-3 mt-auto">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-md">
                    <Mountain className="w-3.5 h-3.5" /> {day.alt}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className={`transition-all duration-300 ${mapExpanded ? "w-full h-full absolute inset-0 z-40 bg-white" : "lg:w-[45%] flex-shrink-0 h-full w-full"}`}>
          <div className="w-full h-full rounded-3xl overflow-hidden relative border border-slate-200 shadow-sm bg-slate-100">
            <div ref={mapContainer} className="w-full h-full" />
            <button onClick={() => setMapExpanded(!mapExpanded)} className="absolute top-4 left-4 z-30 bg-white p-2.5 rounded-xl shadow-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition">
              {mapExpanded ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
