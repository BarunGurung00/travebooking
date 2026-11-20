"use client";

import { useState, useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { X, Calendar, MapPin, Search, Plus, ChevronLeft, Loader2 } from "lucide-react";
import { formatDayDate } from "@/app/data/ebc-itinerary";
import { searchPlaces, reverseGeocode, type Suggestion } from "@/lib/placeSearch";

type EditDayModalProps = {
  isOpen: boolean;
  onClose: () => void;
  initialData: { title: string; dateISO: string; elevation: string; day: number; desc: string; location: string; lat: number; lng: number } | null;
  onSave: (data: { title: string; dateISO: string; elevation: string; desc: string; location: string; lat?: number; lng?: number }) => void;
  onDelete: () => void;
};

const TOKEN = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
const DEFAULT_CENTER = { lat: 27.7172, lng: 85.324 }; // Kathmandu

export default function EditDayModal({ isOpen, onClose, initialData, onSave, onDelete }: EditDayModalProps) {
  const [formData, setFormData] = useState({
    title: "",
    dateISO: "",
    elevation: "",
    desc: "",
    location: "",
    lat: undefined as number | undefined,
    lng: undefined as number | undefined,
  });

  const [isCustomLocationView, setIsCustomLocationView] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Suggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pickedCoords, setPickedCoords] = useState(false); // pin set by a pick or a dropped pin

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinMapContainer = useRef<HTMLDivElement>(null);
  const pinMap = useRef<mapboxgl.Map | null>(null);
  const pinMarker = useRef<mapboxgl.Marker | null>(null);

  useEffect(() => {
    if (isOpen && initialData) {
      setFormData({
        title: initialData.title,
        dateISO: initialData.dateISO,
        elevation: initialData.elevation || "",
        desc: initialData.desc || "",
        location: initialData.location || "",
        lat: initialData.lat,
        lng: initialData.lng,
      });
      setSearchQuery(initialData.location || "");
      setIsCustomLocationView(false);
      setSearchResults([]);
      setConfirmDelete(false);
      setPickedCoords(false);
    }
  }, [isOpen, initialData]);

  // Bias results to this day's pin, else Kathmandu
  const proximity = `${formData.lng ?? DEFAULT_CENTER.lng},${formData.lat ?? DEFAULT_CENTER.lat}`;

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (searchTimer.current) clearTimeout(searchTimer.current);

    if (query.trim().length < 3) {
      setSearchResults([]);
      return;
    }
    searchTimer.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        setSearchResults(await searchPlaces(query.trim(), proximity));
      } catch (e) {
        console.error(e);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);
  };

  const handleSelectLocation = (s: Suggestion) => {
    setFormData({ ...formData, location: s.label, lat: s.lat, lng: s.lng });
    setSearchQuery(s.label);
    setSearchResults([]);
    setPickedCoords(true);
  };

  const geocode = async (query: string): Promise<[number, number] | undefined> => {
    try {
      const results = await searchPlaces(query, proximity);
      const first = results[0];
      return first ? [first.lng, first.lat] : undefined;
    } catch {
      return undefined;
    }
  };

  const handleSave = async () => {
    let lat = formData.lat;
    let lng = formData.lng;

    // The pin must follow the location text. If the user typed a place instead of
    // picking one, resolve it now so the marker matches the label.
    const locationChanged = (formData.location || "").trim() !== (initialData?.location || "").trim();
    const needsPin = formData.location.trim() && (locationChanged || lat === undefined || lng === undefined);

    if (needsPin && !pickedCoords) {
      const center = await geocode(formData.location);
      if (center) {
        lng = center[0];
        lat = center[1];
      } else {
        lat = initialData?.lat;
        lng = initialData?.lng;
      }
    }

    onSave({ ...formData, lat, lng });
    onClose();
  };

  // ── Pin map (custom location view) ──
  useEffect(() => {
    if (!isCustomLocationView) {
      if (pinMap.current) {
        pinMap.current.remove();
        pinMap.current = null;
        pinMarker.current = null;
      }
      return;
    }
    if (!pinMapContainer.current || pinMap.current) return;

    mapboxgl.accessToken = TOKEN || "";
    const map = new mapboxgl.Map({
      container: pinMapContainer.current,
      style: "mapbox://styles/mapbox/outdoors-v12",
      center: [formData.lng ?? DEFAULT_CENTER.lng, formData.lat ?? DEFAULT_CENTER.lat],
      zoom: 12,
      attributionControl: false,
    });
    pinMap.current = map;

    if (formData.lat != null && formData.lng != null) {
      pinMarker.current = new mapboxgl.Marker({ color: "#0284c7" })
        .setLngLat([formData.lng, formData.lat])
        .addTo(map);
    }

    map.on("click", async (e) => {
      const { lng, lat } = e.lngLat;
      pinMarker.current?.remove();
      pinMarker.current = new mapboxgl.Marker({ color: "#0284c7" }).setLngLat([lng, lat]).addTo(map);
      setFormData((prev) => ({ ...prev, lat, lng }));
      setPickedCoords(true);

      const label = await reverseGeocode(lng, lat);
      setFormData((prev) => ({ ...prev, lat, lng, location: label }));
      setSearchQuery(label);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCustomLocationView]);

  if (!isOpen) return null;

  // ─── CUSTOM LOCATION VIEW (type a label + drop the pin) ───
  if (isCustomLocationView) {
    return (
      <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-6">
        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
        <div className="relative bg-white w-full sm:max-w-md max-h-[92dvh] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col">
          <div className="flex items-center justify-between p-6 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <button onClick={() => setIsCustomLocationView(false)} className="p-1.5 hover:bg-slate-100 rounded-full transition">
                <ChevronLeft className="w-5 h-5 text-slate-600" />
              </button>
              <h2 className="text-xl font-black text-slate-900">Add a location</h2>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition">
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>

          <div className="p-6 space-y-5 overflow-y-auto">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Custom location</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder="i.e. campsite, friend's house, viewpoint."
                className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-sky-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-bold text-slate-700">Pin on the map</label>
                <span className="text-[11px] font-semibold text-slate-400">
                  {formData.lat != null ? `${formData.lat.toFixed(4)}, ${formData.lng?.toFixed(4)}` : "not placed"}
                </span>
              </div>
              <div className="h-48 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <div ref={pinMapContainer} className="h-full w-full" />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Tap the map to drop the pin — this is what the itinerary will use, even for places the search can't name.
              </p>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Add to</label>
              <div className="flex items-center gap-2 px-4 py-2.5 border border-slate-300 rounded-xl bg-slate-50">
                <Calendar className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium text-slate-700">{formatDayDate(formData.dateISO)}</span>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6 border-t border-slate-100 bg-slate-50 flex justify-end">
            <button onClick={handleSave} className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl transition">
              Save
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── MAIN EDIT DAY VIEW ───
  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[92dvh]">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-xl font-black text-slate-900">Edit Day {initialData?.day}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Location</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search a place..."
                className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-sky-500"
              />
              {isSearching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
              )}

              {searchResults.length > 0 && (
                <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-lg z-[110] max-h-56 overflow-y-auto">
                  {searchResults.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => handleSelectLocation(s)}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 border-b border-slate-100 last:border-0 flex items-start gap-2"
                    >
                      <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                      <span className="text-slate-700 flex-1">{s.label}</span>
                      {s.kind === "poi" && (
                        <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400 mt-1">nearby</span>
                      )}
                      {s.kind === "wiki" && (
                        <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400 mt-1">wikipedia</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                {!isSearching && searchQuery.trim().length >= 3 && searchResults.length === 0
                  ? "No match — drop a pin instead"
                  : ""}
              </span>
              <button
                onClick={() => setIsCustomLocationView(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-700 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add your own
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Date</label>
            <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-600">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>{formatDayDate(formData.dateISO)}</span>
              <span className="ml-auto text-[10px] font-bold uppercase tracking-wide text-slate-400">From trip dates</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Elevation</label>
            <input
              type="text"
              value={formData.elevation}
              onChange={(e) => setFormData({ ...formData, elevation: e.target.value })}
              placeholder="e.g. 3,440m"
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Description</label>
            <textarea
              value={formData.desc}
              onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
              rows={3}
              className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm font-medium focus:outline-none focus:border-sky-500 resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6 border-t border-slate-100 flex items-center justify-between gap-2 flex-shrink-0">
          <button
            onClick={() => {
              if (!confirmDelete) {
                setConfirmDelete(true);
              } else {
                onDelete();
                onClose();
              }
            }}
            className={`px-4 py-2.5 text-sm font-bold rounded-xl transition ${confirmDelete
              ? "bg-red-600 text-white hover:bg-red-700"
              : "text-red-600 hover:bg-red-50"
              }`}
          >
            {confirmDelete ? "Confirm Delete?" : "Delete Day"}
          </button>

          <button onClick={handleSave} className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl transition">
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
