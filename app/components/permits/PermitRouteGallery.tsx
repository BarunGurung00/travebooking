"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { GalleryImage } from "./PermitGallery";

/**
 * Landmark/route photos. One image fills the available width; multiple images
 * become a horizontal, snap-scrolling strip (showing a peek of the next card
 * on mobile, with arrow buttons as an explicit affordance).
 */
export default function PermitRouteGallery({
  name,
  images,
}: {
  name: string;
  images: GalleryImage[];
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  if (images.length === 0) return null;

  const hasMultiple = images.length > 1;

  const scroll = (direction: 1 | -1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const firstCard = scroller.firstElementChild as HTMLElement | null;
    const cardWidth = firstCard?.getBoundingClientRect().width ?? scroller.clientWidth * 0.64;
    scroller.scrollBy({ left: (cardWidth + 12) * direction, behavior: "smooth" });
  };

  return (
    <div className="mt-2 max-w-3xl">
      {hasMultiple && (
        <div className="mb-2 flex items-center justify-end gap-1.5">
          <span className="mr-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">
            Swipe
          </span>
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label="Scroll to previous route photo"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-sky-300 hover:text-sky-700"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label="Scroll to next route photo"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-sky-300 hover:text-sky-700"
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      )}

      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2"
        aria-label="Along the route photos"
      >
        {images.map((image, index) => (
          <figure
            key={image.id}
            className={`shrink-0 snap-start ${
              hasMultiple
                ? "w-[64%] sm:w-[calc(50%-0.375rem)] lg:w-[calc(33.333%-0.5rem)]"
                : "w-full"
            }`}
          >
            <img
              src={image.src}
              alt={image.alt ?? `${name} route photo ${index + 1}`}
              className="aspect-[16/9] w-full rounded-xl border border-slate-200 object-cover"
            />
            {(image.caption || image.credit) && (
              <figcaption className="mt-2 text-xs leading-5 text-slate-500">
                {image.caption}
                {image.caption && image.credit ? " · " : ""}
                {image.credit ? `Photo: ${image.credit}` : ""}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  );
}
