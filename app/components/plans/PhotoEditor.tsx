"use client";

import { useState } from "react";
import { X, ImagePlus, RotateCcw } from "lucide-react";

/**
 * Change the photo for a day or a stop.
 * Keeps it to one field: the URL that the resolver and every card already read.
 */
export default function PhotoEditor({
  isOpen,
  title,
  current,
  mapThumb,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  title: string;
  current?: string | null;
  /** "use the map thumbnail" option, when the item has coordinates */
  mapThumb?: string | null;
  onClose: () => void;
  onSave: (url: string | null) => void;
}) {
  const [value, setValue] = useState(current ?? "");
  const [preview, setPreview] = useState(current ?? "");

  if (!isOpen) return null;

  const apply = (url: string | null) => {
    onSave(url);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-black text-slate-900">Photo for “{title}”</h2>
          <button onClick={onClose} aria-label="Close" className="p-1.5 rounded-full hover:bg-slate-100">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <div className="w-full h-32 rounded-xl overflow-hidden bg-slate-100 mb-3">
          {preview ? (
            <img src={preview} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[11px] font-semibold text-slate-400">
              no photo yet
            </div>
          )}
        </div>

        <label className="block text-[11px] font-bold text-slate-600 mb-1">Image URL</label>
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setPreview(e.target.value);
          }}
          placeholder="https://upload.wikimedia.org/…"
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:border-sky-500"
        />

        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            onClick={() => apply(null)}
            className="flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-900"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>

          <div className="flex items-center gap-2">
            {mapThumb && (
              <button
                onClick={() => apply(mapThumb)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-[11px] font-bold text-slate-600 hover:bg-slate-50"
              >
                Use map image
              </button>
            )}
            <button
              onClick={() => apply(value.trim() || null)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800"
            >
              <ImagePlus className="w-3.5 h-3.5" /> Save photo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
