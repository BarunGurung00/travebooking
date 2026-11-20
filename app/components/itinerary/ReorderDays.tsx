"use client";

import { useEffect, useRef, useState } from "react";
import { X, GripVertical, ChevronUp, ChevronDown, Check } from "lucide-react";
import type { ItineraryDay } from "@/app/data/ebc-itinerary";

/**
 * Reorder days.
 *
 * Drag works with the HTML5 drag events (desktop/mouse). Touch devices don't
 * fire those, so every row also has ▲▼ buttons — same result, no library.
 * Nothing is applied until "Confirm order", so a mis-drag costs one Cancel.
 */
export default function ReorderDays({
  isOpen,
  days,
  onClose,
  onConfirm,
}: {
  isOpen: boolean;
  days: ItineraryDay[];
  onClose: () => void;
  onConfirm: (ordered: ItineraryDay[]) => void;
}) {
  const [draft, setDraft] = useState<ItineraryDay[]>(days);
  const dragIndex = useRef<number | null>(null);

  // Re-seed whenever the sheet opens with a fresh itinerary
  useEffect(() => {
    if (isOpen) setDraft(days);
  }, [isOpen, days]);

  if (!isOpen) return null;

  const move = (from: number, to: number) => {
    if (to < 0 || to >= draft.length || from === to) return;
    const next = [...draft];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setDraft(next);
  };

  const handleDrop = (to: number) => {
    const from = dragIndex.current;
    dragIndex.current = null;
    if (from === null) return;
    move(from, to);
  };

  return (
    <div className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white w-full sm:max-w-md max-h-[92dvh] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-black text-slate-900">Rearrange days</h2>
            <p className="text-xs text-slate-500 mt-0.5">Drag a day, or use the arrows. Numbers and dates update when you confirm.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 hover:bg-slate-100 rounded-full transition">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-4 space-y-2 overflow-y-auto">
          {draft.map((day, index) => (
            <div
              key={day.id}
              draggable
              onDragStart={() => { dragIndex.current = index; }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(index)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 cursor-grab active:cursor-grabbing"
            >
              <GripVertical className="w-4 h-4 text-slate-300 shrink-0 hidden sm:block" />

              <span className="w-6 h-6 shrink-0 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold flex items-center justify-center">
                {index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate">{day.title}</p>
                <p className="text-[10px] text-slate-400 truncate">{day.location || "No location"}</p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => move(index, index - 1)}
                  disabled={index === 0}
                  aria-label="Move up"
                  className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  onClick={() => move(index, index + 1)}
                  disabled={index === draft.length - 1}
                  aria-label="Move down"
                  className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 disabled:opacity-30 transition"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 sm:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-5 border-t border-slate-100 flex items-center justify-between gap-2">
          <button onClick={onClose} className="px-4 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition">
            Cancel
          </button>
          <button
            onClick={() => onConfirm(draft)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl transition"
          >
            <Check className="w-4 h-4" /> Confirm order
          </button>
        </div>
      </div>
    </div>
  );
}
