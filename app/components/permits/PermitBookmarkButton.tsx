"use client";

import { useEffect, useState } from "react";
import { Bookmark, Check, Heart } from "lucide-react";
import { usePermitBookmarks } from "./PermitBookmarkProvider";

export default function PermitBookmarkButton({
  permitId,
  showTooltip = true,
  icon = "bookmark",
  savedToast = false,
}: {
  permitId: string;
  showTooltip?: boolean;
  /** "heart" is used by photo cards; both save to the same permit bookmarks. */
  icon?: "bookmark" | "heart";
  /** Show a short "Saved successfully" confirmation after adding. */
  savedToast?: boolean;
}) {
  const { isBookmarked, toggleBookmark } = usePermitBookmarks();
  const saved = isBookmarked(permitId);
  const [justSaved, setJustSaved] = useState(false);

  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setJustSaved(false), 1600);
    return () => clearTimeout(timer);
  }, [justSaved]);

  return (
    <div className="relative group">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const willSave = !saved;
          toggleBookmark(permitId);
          if (savedToast) setJustSaved(willSave);
        }}
        aria-pressed={saved}
        aria-label={saved ? "Remove permit from saved" : "Save this permit"}
        className={`p-2 rounded-xl transition-all border flex items-center justify-center ${
          saved
            ? "bg-sky-50 border-sky-200 text-sky-600"
            : "bg-white border-slate-200 text-slate-400 hover:bg-sky-50 hover:border-sky-200 hover:text-sky-600"
        }`}
      >
        {icon === "heart" ? (
          <Heart
            className={`w-4 h-4 ${saved ? "fill-sky-600 text-sky-600" : ""}`}
          />
        ) : saved ? (
          <Check className="w-4 h-4" />
        ) : (
          <Bookmark className="w-4 h-4" />
        )}
      </button>

      {savedToast && justSaved && (
        <span
          role="status"
          className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 whitespace-nowrap rounded-md border border-sky-200 bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-700 shadow-sm"
        >
          Saved successfully
        </span>
      )}

      {/* Hover Tooltip (Only shows if showTooltip is true) */}
      {showTooltip && !justSaved && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-slate-900 text-white text-[10px] font-bold rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
          {saved ? "Saved to My Permits" : "Save this permit"}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
        </div>
      )}
    </div>
  );
}
