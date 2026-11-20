"use client";

import { useState, useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Edit2, Mountain, Save, Maximize2, X } from "lucide-react";
import { ItineraryDay } from "@/app/data/ebc-itinerary";

export default function ItineraryEditor({
  initialData,
  onEdit,
  showEdit = true,
}: {
  initialData: ItineraryDay[];
  /** When provided, "Edit" leaves the read-only view instead of toggling inline editing. */
  onEdit?: () => void;
  /** Hide the edit control (e.g. when the page offers a single "Personalize" CTA). */
  showEdit?: boolean;
}) {
  const [days, setDays] = useState<ItineraryDay[]>(initialData);
  const [isEditing, setIsEditing] = useState(false);                    // This appears in the Trek details page that shows the itinerary in each Treks
  const [activeDay, setActiveDay] = useState<number>(1);
  const [mapExpanded, setMapExpanded] = useState(false);
                                         
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);

  // Initialize Mapbox
  useEffect(() => {
    if (map.current || !mapContainer.current) return;

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || "";
    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: "mapbox://styles/mapbox/outdoors-v12",
      center: [86.7140, 27.8069],
      zoom: 8,
      attributionControl: false,
    });

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  // Update Map Markers & Line
  useEffect(() => {
    if (!map.current) return;
    const mapInstance = map.current;

    const updateMap = () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      days.forEach((day) => {
        const isActive = day.day === activeDay;
        const marker = new mapboxgl.Marker({
          color: isActive ? "#0284c7" : "#64748b",
          scale: isActive ? 1.2 : 1,
        })
          .setLngLat([day.lng, day.lat])
          .addTo(mapInstance);

        markersRef.current.push(marker);
      });

      const geojson: any = {
        type: "Feature",
        properties: {},
        geometry: { type: "LineString", coordinates: days.map((d) => [d.lng, d.lat]) },
      };

      if (mapInstance.getSource("route")) {
        (mapInstance.getSource("route") as mapboxgl.GeoJSONSource).setData(geojson);
      } else {
        mapInstance.addSource("route", { type: "geojson", data: geojson });
        mapInstance.addLayer({
          id: "route",
          type: "line",
          source: "route",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": "#0ea5e9", "line-width": 3, "line-dasharray": [2, 2] },
        });
      }
    };

    if (mapInstance.isStyleLoaded()) {
      updateMap();
    } else {
      mapInstance.on("load", updateMap);
    }

    const active = days.find((d) => d.day === activeDay);
    if (active) {
      mapInstance.flyTo({ center: [active.lng, active.lat], zoom: 11, duration: 1000 });
    }
  }, [days, activeDay]);

  // Resize Map when layout changes
  useEffect(() => {
    if (map.current) setTimeout(() => map.current?.resize(), 300);
  }, [mapExpanded]);

  const handleUpdate = (dayNum: number, field: "title" | "desc", value: string) => {
    setDays((prev) => prev.map((d) => (d.day === dayNum ? { ...d, [field]: value } : d)));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col h-[800px] relative">
      
      {/* 1. TIMELINE (Hides when map is expanded) */}
      {!mapExpanded && (
        <div className="w-full lg:w-1/2 h-full overflow-y-auto border-r border-slate-200 flex flex-col absolute lg:static inset-0 z-10 bg-white">
          <div className="sticky top-0 bg-white z-20 border-b border-slate-200 p-5 flex items-center justify-between">
            <h2 className="text-xl font-extrabold text-slate-900">Your Itinerary</h2>
            {!showEdit ? null : onEdit ? (
              <button onClick={onEdit} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"><Edit2 className="w-3.5 h-3.5" /> Edit itinerary</button>
            ) : isEditing ? (
              <div className="flex items-center gap-2">
                <button onClick={() => setIsEditing(false)} className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
                <button onClick={() => setIsEditing(false)} className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-lg transition"><Save className="w-3.5 h-3.5" /> Save</button>
              </div>
            ) : (
              <button onClick={() => setIsEditing(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg transition"><Edit2 className="w-3.5 h-3.5" /> Edit</button>
            )}
          </div>
          <div className="p-5 space-y-4">
            {days.map((day) => (
              <div key={day.day} onClick={() => setActiveDay(day.day)} className={`relative p-4 rounded-xl border transition-all cursor-pointer ${activeDay === day.day ? "border-sky-500 bg-sky-50 ring-1 ring-sky-500/20" : "border-slate-200 hover:border-slate-300 bg-white"}`}>
                <div className="flex items-start gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-sm ${activeDay === day.day ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"}`}>{day.day}</div>
                  <div className="flex-1">
                    {isEditing ? (
                      <div className="space-y-2">
                        <input type="text" value={day.title} onChange={(e) => handleUpdate(day.day, "title", e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg text-sm font-bold focus:ring-2 focus:ring-sky-500 outline-none" />
                        <textarea value={day.desc} onChange={(e) => handleUpdate(day.day, "desc", e.target.value)} rows={2} className="w-full p-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-sky-500 outline-none resize-none" />
                      </div>
                    ) : (
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">{day.title}</h3>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{day.desc}</p>
                        <div className="flex items-center gap-3 mt-2 text-[11px] font-semibold text-slate-400"><span className="flex items-center gap-1"><Mountain className="w-3 h-3" /> {day.elevation}</span></div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. MAP (Always mounted, CSS changes) */}
      <div className={`h-full bg-slate-100 transition-all duration-300 ${
        mapExpanded 
          ? "w-full absolute inset-0 z-40" 
          : "hidden lg:block lg:w-1/2 lg:absolute lg:right-0 lg:top-0"
      }`}>
        <div ref={mapContainer} className="w-full h-full" />
        
        {/* Map Controls */}
        <div className="absolute top-4 left-4 z-50">
          <button 
            onClick={() => setMapExpanded(!mapExpanded)} 
            className="bg-white p-2.5 rounded-xl shadow-lg border border-slate-200 hover:bg-slate-50 text-slate-700 transition"
          >
            {mapExpanded ? <X className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
        </div>

        {/* Edit Button (Only visible when expanded) */}
        {mapExpanded && (
          <div className="absolute top-4 right-4 z-50">
            {!showEdit ? null : onEdit ? (
              <button onClick={onEdit} className="flex items-center gap-1.5 px-4 py-2 bg-white rounded-xl shadow-lg border border-slate-200 hover:bg-slate-50 text-slate-900 text-sm font-bold transition">
                <Edit2 className="w-4 h-4" /> Edit itinerary
              </button>
            ) : isEditing ? (
              <div className="flex items-center gap-2 bg-white p-1 rounded-xl shadow-lg border border-slate-200">
                <button onClick={() => setIsEditing(false)} className="px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition">Cancel</button>
                <button onClick={() => setIsEditing(false)} className="flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-lg transition"><Save className="w-3.5 h-3.5" /> Save</button>
              </div>
            ) : (
              <button onClick={() => setIsEditing(true)} className="flex items-center gap-1.5 px-4 py-2 bg-white rounded-xl shadow-lg border border-slate-200 hover:bg-slate-50 text-slate-900 text-sm font-bold transition">
                <Edit2 className="w-4 h-4" /> Edit
              </button>
            )}
          </div>
        )}

        {/* Horizontal Scroll for Expanded Map */}
        {mapExpanded && (
          <div className="absolute bottom-6 left-0 right-0 z-50 overflow-x-auto no-scrollbar flex items-center gap-3 px-6 pb-2">
            {days.map((day) => (
              <div 
                key={day.day} 
                onClick={() => setActiveDay(day.day)} 
                className={`cursor-pointer flex-shrink-0 w-[280px] p-4 rounded-xl shadow-lg border transition-all ${
                  activeDay === day.day ? "bg-sky-50 border-sky-500" : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${activeDay === day.day ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-500"}`}>Day {day.day}</span>
                  <span className="text-[10px] font-bold text-slate-400">{day.elevation}</span>
                </div>
                <div className="text-sm font-bold text-slate-900 line-clamp-1">{day.title}</div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
