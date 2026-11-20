"use client";

import { useRef, useState } from "react";
import { X, Check, ImageOff, Upload, Loader2 } from "lucide-react";
import { COVER_CHOICES, DEFAULT_COVER } from "@/lib/planCover";
import { fileToCoverDataUrl } from "@/lib/imageResize";

/**
 * Change a single trip's cover. One image per plan, no gallery: whatever is
 * picked here becomes SavedPlan.coverImage.
 */
export default function CoverPicker({
  isOpen,
  current,
  onClose,
  onSelect,
}: {
  isOpen: boolean;
  current?: string | null;
  onClose: () => void;
  onSelect: (src: string) => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please choose an image file");
      return;
    }
    setIsUploading(true);
    setUploadError(null);
    try {
      // Downscaled in the browser before it ever reaches the server
      const dataUrl = await fileToCoverDataUrl(file);
      onSelect(dataUrl);
      onClose();
    } catch (e: any) {
      setUploadError(e?.message || "Could not read that image");
    } finally {
      setIsUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-6">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white w-full sm:max-w-lg max-h-[92dvh] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-black text-slate-900">Trip cover</h2>
            <p className="text-xs text-slate-500 mt-0.5">One photo per plan — shown everywhere this plan appears.</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 hover:bg-slate-100 rounded-full transition">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto">
          {/* Upload your own */}
          <div className="mb-4">
            <input
              ref={fileInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
            <button
              onClick={() => fileInput.current?.click()}
              disabled={isUploading}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-slate-300 text-sm font-bold text-slate-700 hover:border-sky-500 hover:text-sky-600 hover:bg-sky-50 transition disabled:opacity-60"
            >
              {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              {isUploading ? "Preparing photo..." : "Upload your own photo"}
            </button>
            {uploadError && <p className="mt-2 text-[11px] font-semibold text-red-600">{uploadError}</p>}
            <p className="mt-2 text-[11px] text-slate-400">Resized to 1200px in your browser before saving.</p>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            <button
              onClick={() => { onSelect(DEFAULT_COVER); onClose(); }}
              className={`group relative aspect-square overflow-hidden rounded-xl border-2 transition ${!current || current === DEFAULT_COVER ? "border-sky-500" : "border-transparent hover:border-slate-300"}`}
            >
              <img src={DEFAULT_COVER} alt="Default cover" className="h-full w-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-slate-900/60 px-1.5 py-1 text-[9px] font-bold text-white flex items-center justify-center gap-1">
                <ImageOff className="w-3 h-3" /> Default
              </span>
            </button>

            {COVER_CHOICES.map((c) => {
              const selected = current === c.src;
              return (
                <button
                  key={c.src}
                  onClick={() => { onSelect(c.src); onClose(); }}
                  title={c.label}
                  className={`group relative aspect-square overflow-hidden rounded-xl border-2 transition ${selected ? "border-sky-500" : "border-transparent hover:border-slate-300"}`}
                >
                  <img src={c.src} alt={c.label} className="h-full w-full object-cover" loading="lazy" />
                  {selected && (
                    <span className="absolute top-1 right-1 bg-sky-600 text-white rounded-full p-0.5">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
