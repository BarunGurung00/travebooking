"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";

export type GalleryImage = {
  id: number;
  src: string;
  alt: string | null;
  caption: string | null;
  credit: string | null;
};

export default function PermitGallery({
  name,
  images,
}: {
  name: string;
  images: GalleryImage[];
}) {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!zoomed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomed(false);
      if (event.key === "ArrowRight") {
        setActive((value) => (Math.min(value, images.length - 1) + 1) % images.length);
      }
      if (event.key === "ArrowLeft") {
        setActive(
          (value) =>
            (Math.min(value, images.length - 1) - 1 + images.length) % images.length
        );
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [zoomed, images.length]);

  if (images.length === 0) return null;

  const currentIndex = Math.min(active, images.length - 1);
  const current = images[currentIndex];
  const hasMultiple = images.length > 1;
  const openAt = (index: number) => {
    setActive(index);
    setZoomed(true);
  };
  const go = (delta: number) =>
    setActive((currentIndex + delta + images.length) % images.length);

  return (
    <div>
      {hasMultiple ? (
        <div
          className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4"
          aria-label="Permit document photos"
        >
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => openAt(index)}
              aria-label={`View photo ${index + 1} of ${images.length}`}
              className="group relative block cursor-zoom-in overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
            >
              <img
                src={image.src}
                alt={image.alt ?? `${name} photo ${index + 1}`}
                className="aspect-[4/3] w-full object-cover transition-transform duration-200 group-hover:scale-[1.01]"
              />
              <span className="absolute bottom-1.5 right-1.5 rounded-full bg-black/60 p-1.5 text-white">
                <ZoomIn className="h-3 w-3" aria-hidden />
              </span>
            </button>
          ))}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => openAt(0)}
          className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
        >
          <img
            src={current.src}
            alt={current.alt ?? name}
            className="aspect-[16/9] w-full object-cover transition-transform duration-200 group-hover:scale-[1.01]"
          />
          <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] font-bold text-white">
            <ZoomIn className="h-3 w-3" aria-hidden />
            View
          </span>
        </button>
      )}

      {(current.caption || current.credit) && (
        <p className="mt-2 text-xs leading-5 text-slate-500">
          {current.caption}
          {current.caption && current.credit ? " · " : ""}
          {current.credit ? `Photo: ${current.credit}` : ""}
        </p>
      )}

      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${name} photos`}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Close photo viewer"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>

          {hasMultiple && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                go(-1);
              }}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 sm:left-6"
            >
              <ChevronLeft className="h-6 w-6" aria-hidden />
            </button>
          )}

          <figure
            className="max-h-full max-w-5xl"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              src={current.src}
              alt={current.alt ?? name}
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
            {(current.caption || current.credit) && (
              <figcaption className="mt-3 text-center text-xs text-white/80">
                {current.caption}
                {current.caption && current.credit ? " · " : ""}
                {current.credit ? `Photo: ${current.credit}` : ""}
              </figcaption>
            )}
          </figure>

          {hasMultiple && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                go(1);
              }}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2 text-white hover:bg-white/20 sm:right-6"
            >
              <ChevronRight className="h-6 w-6" aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
