"use client";

import { useState } from "react";
import { Plus, Image as ImageIcon } from "lucide-react";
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
  onAdd,
}: {
  lat?: number | null;
  lng?: number | null;
  image?: string | null;
  /** Region image from imageForDay(); may point at a file we don't have yet */
  fallback?: string | null;
  alt?: string;
  className?: string;
  rounded?: string;
  /** When set, an empty slot renders a "+ Add image" action instead of artwork */
  onAdd?: () => void;
}) {
  const candidates = [
    image && (/^https?:\/\//.test(image) || image.startsWith("/")) ? image : null,
    typeof lat === "number" && typeof lng === "number" ? mapboxThumb(lat, lng, 320, 240) : null,
  ].filter(Boolean) as string[];

  const [idx, setIdx] = useState(0);

  // Nothing loaded: offer to add a photo (editor) or say so plainly (view/chat)
  if (candidates.length === 0 || idx >= candidates.length) {
    if (onAdd) {
      return (
        <button
          type="button"
          onClick={onAdd}
          className={`flex flex-col items-center justify-center gap-0.5 bg-slate-50 border border-dashed border-slate-300 text-slate-400 hover:text-sky-600 hover:border-sky-300 transition shrink-0 ${rounded} ${className}`}
        >
          <Plus className="w-4 h-4" />
          <span className="text-[9px] font-bold leading-tight text-center">Add image</span>
        </button>
      );
    }
    return (
      <div className={`flex items-center justify-center bg-slate-50 border border-dashed border-slate-200 text-slate-300 shrink-0 ${rounded} ${className}`}>
        <ImageIcon className="w-4 h-4" />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-slate-100 shrink-0 ${rounded} ${className}`}>
      <img
        src={candidates[idx]}
        alt={alt}
        loading="lazy"
        onError={() => setIdx((i) => i + 1)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
