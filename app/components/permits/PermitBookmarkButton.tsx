"use client";

import { Bookmark, Check } from "lucide-react";
import { usePermitBookmarks } from "./PermitBookmarkProvider";

export default function PermitBookmarkButton({ 
  permitId, 
  showTooltip = true 
}: { 
  permitId: string; 
  showTooltip?: boolean;
}) {
  const { isBookmarked, toggleBookmark } = usePermitBookmarks();
  const saved = isBookmarked(permitId);

  return (
    <div className="relative group">
      <button
        onClick={(e) => {
          e.preventDefault();
          toggleBookmark(permitId);
        }}
        className={`p-2 rounded-xl transition-all border flex items-center justify-center ${
          saved
            ? "bg-green-50 border-green-200 text-green-600"
            : "bg-white border-slate-200 text-slate-400 hover:bg-sky-50 hover:border-sky-200 hover:text-sky-600"
        }`}
      >
        {saved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
      </button>

      {/* Hover Tooltip (Only shows if showTooltip is true) */}
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 bg-slate-900 text-white text-[10px] font-bold rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
          {saved ? "Saved to My Permits" : "Save this permit"}
          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900"></div>
        </div>
      )}
    </div>
  );
}
