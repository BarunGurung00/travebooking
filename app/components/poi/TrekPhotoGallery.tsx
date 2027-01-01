"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";

export type GalleryPhoto = { url: string; alt?: string | null };

/** Gallery rendered from `TrekPhoto` rows (no filename probing). */
export default function TrekPhotoGallery({
  photos,
  name,
}: {
  photos: GalleryPhoto[];
  name: string;
}) {
  const [current, setCurrent] = useState(0);
  const [expanded, setExpanded] = useState(false);

  if (photos.length === 0) {
    return (
      <div
        className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{
          backgroundImage:
            "url('https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1920&q=80')",
        }}
      />
    );
  }

  const idx = Math.min(current, photos.length - 1);
  const prev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrent((idx - 1 + photos.length) % photos.length);
  };
  const next = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCurrent((idx + 1) % photos.length);
  };

  return (
    <div
      className={`transition-all duration-300 ${
        expanded
          ? "fixed inset-0 z-50 bg-slate-900/95 flex items-center justify-center backdrop-blur-sm"
          : "absolute inset-0"
      }`}
    >
      <div className="relative h-full w-full">
        {photos.map((photo, index) => (
          <img
            key={`${photo.url}-${index}`}
            src={photo.url}
            alt={photo.alt ?? `${name} photo ${index + 1}`}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
              index === idx ? "opacity-100" : "opacity-0"
            } ${expanded ? "!object-contain p-4 sm:p-12" : ""}`}
          />
        ))}
      </div>

      {!expanded && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent" />
      )}

      {!expanded && (
        <button
          onClick={() => setExpanded(true)}
          className="absolute bottom-8 right-6 z-20 flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-bold text-white shadow-lg transition hover:bg-slate-900"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          View Gallery {photos.length > 1 && `(${idx + 1}/${photos.length})`}
        </button>
      )}

      {expanded && (
        <>
          <button
            onClick={() => setExpanded(false)}
            className="absolute right-6 top-6 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>

          {photos.length > 1 && (
            <>
              <button
                onClick={prev}
                className="absolute left-6 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
              >
                <ChevronLeft className="h-8 w-8" />
              </button>
              <button
                onClick={next}
                className="absolute right-6 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
              >
                <ChevronRight className="h-8 w-8" />
              </button>
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-1.5 text-sm font-bold text-white backdrop-blur">
                {idx + 1} / {photos.length}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
