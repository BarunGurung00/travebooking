"use client";

import { useState } from "react";
import { mapboxThumb } from "@/lib/stopImage";

/**
 * Image for a whole day, used by the chat pane, the view page and the editor so
 * all three look identical:
 *   day photo -> map thumbnail of the day's coordinates -> region photo -> artwork
 */
export default function DayThumb({
  lat,
  lng,
  image,
  fallback,
  alt = "",
  className = "",
  rounded = "rounded-lg",
}: {
  lat?: number | null;
  lng?: number | null;
  image?: string | null;
  /** Region image from imageForDay(); may point at a file we don't have yet */
  fallback?: string | null;
  alt?: string;
  className?: string;
  rounded?: string;
}) {
  const candidates = [
    image && /^https?:\/\//.test(image) ? image : null,
    typeof lat === "number" && typeof lng === "number" ? mapboxThumb(lat, lng, 320, 240) : null,
    "/images/default-cover.svg",
  ].filter(Boolean) as string[];

  const [idx, setIdx] = useState(0);

  return (
    <div className={`overflow-hidden bg-slate-100 shrink-0 ${rounded} ${className}`}>
      <img
        src={candidates[Math.min(idx, candidates.length - 1)]}
        alt={alt}
        loading="lazy"
        onError={() => setIdx((i) => Math.min(i + 1, candidates.length - 1))}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
