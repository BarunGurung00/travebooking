"use client";

import { useState, useEffect, useRef } from "react";
import { X, Plane, Bus, Car, Bike, Utensils, Bed, StickyNote, MapPin, Search, Loader2 } from "lucide-react";
import { BlockType, Block } from "@/app/data/ebc-itinerary";
import { searchPlaces, type Suggestion } from "@/lib/placeSearch";

type AddBlockModalProps = {// This is the section that opens up in the middle of the screen and blocks the background to edit infos.
  isOpen: boolean;
  onClose: () => void;
  type: BlockType;
  initialData?: Block | null;
  onSave: (data: any) => void;
};

export default function AddBlockModal({ isOpen, onClose, type, initialData, onSave }: AddBlockModalProps) {
  const [transportMode, setTransportMode] = useState<"plane" | "bus" | "car" | "bike">("bus");

  const [formData, setFormData] = useState({
    title: "",
    desc: "",
    from: "",
    to: "",
    address: "",
    time: "",
    lat: undefined as number | undefined,
    lng: undefined as number | undefined,
    image: "" as string,
  });

  const [results, setResults] = useState<Suggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Address search → the block gets real coordinates, so it can be pinned. */
  const handleAddress = (value: string) => {
    setFormData((prev) => ({ ...prev, address: value, lat: undefined, lng: undefined }));
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (value.trim().length < 3) {
      setResults([]);
      return;
    }
    searchTimer.current = setTimeout(async () => {
      setIsSearching(true);
      try {
        setResults(await searchPlaces(value.trim()));
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);
  };

  useEffect(() => {
    if (isOpen) {
      setFormData({
        title: initialData?.title || "",
        desc: initialData?.desc || "",
        from: initialData?.from || "",
        to: initialData?.to || "",
        address: initialData?.address || "",
        time: initialData?.time || "",
        lat: initialData?.lat,
        lng: initialData?.lng,
        image: initialData?.image ?? "",
      });
      setResults([]);
      setTransportMode(initialData?.mode || "bus");
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const getTitle = () => {
    if (initialData) return "Edit details";
    if (type === "transport") return "Add transportation";
    if (type === "food") return "Add a restaurant";
    if (type === "stay") return "Add accommodation";
    if (type === "place") return "Add a place to go";
    return "Add a note";
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-stretch sm:justify-end">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
       <div className="relative w-full sm:max-w-md h-auto max-h-[92dvh] sm:h-full sm:max-h-none bg-white shadow-2xl flex flex-col rounded-t-3xl sm:rounded-none animate-in slide-in-from-bottom sm:slide-in-from-right duration-300">
       
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <h2 className="text-xl font-extrabold text-slate-900">{getTitle()}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition"><X className="w-5 h-5 text-slate-500" /></button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">

          {/* TRANSPORT MODE SELECTOR */}
          {type === "transport" && (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">Type of transportation</label>
              <div className="grid grid-cols-4 gap-2">
                <button onClick={() => setTransportMode("plane")} className={`flex flex-col items-center justify-center gap-1 py-3 rounded-xl border text-xs font-bold transition ${transportMode === "plane" ? "bg-sky-50 border-sky-500 text-sky-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  <Plane className="w-5 h-5" /> Flight
                </button>
                <button onClick={() => setTransportMode("bus")} className={`flex flex-col items-center justify-center gap-1 py-3 rounded-xl border text-xs font-bold transition ${transportMode === "bus" ? "bg-sky-50 border-sky-500 text-sky-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  <Bus className="w-5 h-5" /> Bus
                </button>
                <button onClick={() => setTransportMode("car")} className={`flex flex-col items-center justify-center gap-1 py-3 rounded-xl border text-xs font-bold transition ${transportMode === "car" ? "bg-sky-50 border-sky-500 text-sky-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  <Car className="w-5 h-5" /> Car
                </button>
                <button onClick={() => setTransportMode("bike")} className={`flex flex-col items-center justify-center gap-1 py-3 rounded-xl border text-xs font-bold transition ${transportMode === "bike" ? "bg-sky-50 border-sky-500 text-sky-700" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  <Bike className="w-5 h-5" /> Bike
                </button>
              </div>
            </div>
          )}

          {/* Name Field */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              {type === "transport" ? "Name (Optional)" : "Name"}
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              placeholder={type === "food" ? "e.g. Thamel Momo Hut" : type === "stay" ? "e.g. Hotel Everest View" : "e.g. Morning Flight"}
            />
          </div>

          {/* Time (optional) */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Time (optional)</label>
            <input
              type="text"
              value={formData.time}
              onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
              placeholder="e.g. 8:00 AM"
            />
          </div>

          {/* Transport Specific Fields */}
          {type === "transport" && (
            <>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Departure location</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" value={formData.from} onChange={(e) => setFormData({ ...formData, from: e.target.value })} className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm" placeholder="Start typing a city..." />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Arrival location</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="text" value={formData.to} onChange={(e) => setFormData({ ...formData, to: e.target.value })} className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-xl text-sm" placeholder="Start typing a city..." />
                </div>
              </div>
            </>
          )}

          {/* General Location Field (For Food/Stay/Place) */}
          {(type === "food" || type === "stay" || type === "place") && (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Address / Location</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => handleAddress(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:border-sky-500"
                  placeholder="Search a place..."
                />
                {isSearching && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
                )}

                {results.length > 0 && (
                  <div className="absolute top-full mt-1 left-0 right-0 z-[120] max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg">
                    {results.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          setFormData((prev) => ({ ...prev, address: r.name, lat: r.lat, lng: r.lng }));
                          setResults([]);
                        }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50 border-b border-slate-100 last:border-0 flex items-center gap-2"
                      >
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-700 flex-1 truncate">{r.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Photo */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Photo (optional)</label>
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 shrink-0 rounded-lg overflow-hidden bg-slate-100">
                {formData.image ? (
                  <img src={formData.image} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="w-full h-full flex items-center justify-center text-[9px] font-bold text-slate-400">none</span>
                )}
              </div>
              <input
                type="url"
                value={formData.image}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                placeholder="https://upload.wikimedia.org/…"
                className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-sky-500"
              />
              {formData.image && (
                <button
                  onClick={() => setFormData({ ...formData, image: "" })}
                  className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50"
                  aria-label="Clear photo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="mt-1 text-[10px] text-slate-400">Leave empty to use a map image of this place.</p>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Notes / Description</label>
            <textarea
              value={formData.desc}
              onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
              rows={3}
              className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm resize-none"
              placeholder="Add any specific details..."
            />
          </div>

        </div>

        {/* Footer */}
               <div className="p-4 sm:p-6 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6 border-t border-slate-100 bg-slate-50 flex justify-end">
          <button
            onClick={() => { onSave({ type, mode: transportMode, ...formData }); onClose(); }}
            className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl transition shadow-sm"
          >
            {initialData ? "Save Changes" : "Add to itinerary"}
          </button>
        </div>

      </div>
    </div>
  );
}
