"use client";

import { useState, useEffect, useRef } from "react";
import { X, Search, Calendar, Loader2, Plus } from "lucide-react";
import { searchPlaces, type Suggestion } from "@/lib/placeSearch";

type EditTripModalProps = {
  isOpen: boolean;
  onClose: () => void;
  initialData: {
    title: string;
    destination: string;
    startDate: string; // Changed from dateRange
    endDate: string;   // Changed from dateRange
    description: string;
  };
  onSave: (data: any) => void;
};

export default function EditTripModal({ isOpen, onClose, initialData, onSave }: EditTripModalProps) {
  const [formData, setFormData] = useState(initialData);
  const [results, setResults] = useState<Suggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleDestinationChange = (value: string) => {
    setFormData((prev) => ({ ...prev, destination: value }));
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

  // Reset form when modal opens with new data
  useEffect(() => {
    if (isOpen) setFormData(initialData);
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSave = () => {
    // Format the dates for display (e.g., "Nov 9")
    const formatDate = (dateStr: string) => {
      if (!dateStr) return "";
      const d = new Date(dateStr);
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    };

    const formattedStart = formatDate(formData.startDate);
    const formattedEnd = formatDate(formData.endDate);

    onSave({
      ...formData,
      dateRange: `${formattedStart} → ${formattedEnd}`, // Keep the display string for the header
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      
      {/* Dark Backdrop */}
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity" onClick={onClose} />

      {/* Modal Content */}
      <div className="relative bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-2xl font-black text-slate-900">Edit trip details</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          
          {/* Trip Name */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Trip name</label>
            <input 
              type="text" 
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition"
              placeholder="e.g., Trek to EBC"
            />
          </div>

          {/* Destination */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Destination</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                value={formData.destination}
                onChange={(e) => handleDestinationChange(e.target.value)}
                className="w-full pl-10 pr-10 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition"
                placeholder="Search a place or type your own..."
              />
              {isSearching && (
                <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 animate-spin" />
              )}
              {!isSearching && formData.destination && (
                <button onClick={() => { setFormData({ ...formData, destination: "" }); setResults([]); }}
                  aria-label="Clear destination"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded-md">
                  <X className="w-3.5 h-3.5 text-slate-400" />
                </button>
              )}

              {results.length > 0 && (
                <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-slate-200 rounded-xl shadow-lg z-[110] max-h-52 overflow-y-auto">
                  {results.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => { setFormData({ ...formData, destination: s.name }); setResults([]); }}
                      className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 border-b border-slate-100 last:border-0 flex items-center gap-2"
                    >
                      <span className="flex-1 text-slate-700">{s.label}</span>
                      {s.kind === "wiki" && (
                        <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400">wikipedia</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                {!results.length && !isSearching ? "Can't find it? Name it however you like." : ""}
              </span>
              <button
                type="button"
                onClick={() => {
                  const custom = formData.destination.trim();
                  if (custom) {
                    setFormData((prev) => ({ ...prev, destination: custom }));
                    setResults([]);
                  }
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" /> Add custom destination
              </button>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Start Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input 
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">End Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input 
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition"
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Description</label>
            <textarea 
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 transition resize-none"
              placeholder="What's this trip about? (optional)"
            />
          </div>

        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-100 flex justify-end">
          <button 
            onClick={handleSave}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl transition"
          >
            Save
          </button>
        </div>

      </div>
    </div>
  );
}
