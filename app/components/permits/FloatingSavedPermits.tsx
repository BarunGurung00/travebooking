"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, ChevronDown } from "lucide-react";
import { usePermitBookmarks } from "./PermitBookmarkProvider";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";

export type FloatingSavedPermitOption = { slug: string; name: string; href: string };

/**
 * Compact floating shortcut to saved permits on category, subcategory and
 * permit pages. Hidden on the hub (which already shows the saved panel) and
 * whenever there are no saved permits.
 */
export default function FloatingSavedPermits({
  permits,
}: {
  permits: FloatingSavedPermitOption[];
}) {
  const pathname = usePathname();
  const { savedPermitIds, toggleBookmark } = usePermitBookmarks();
  const [open, setOpen] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<FloatingSavedPermitOption | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const saved = useMemo(() => {
    const bySlug = new Map(permits.map((permit) => [permit.slug, permit]));
    return savedPermitIds
      .map((slug) => bySlug.get(slug))
      .filter((permit): permit is FloatingSavedPermitOption => Boolean(permit));
  }, [permits, savedPermitIds]);

  // Close the popover when a navigation link inside it was followed, or on
  // route changes triggered from elsewhere.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const isHub = pathname === "/Nepal-Permits";
  if (isHub || saved.length === 0) return null;

  return (
    <div
      ref={wrapperRef}
      className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-40 sm:bottom-6 sm:right-6"
    >
      <div className="relative">
        {open && (
          <div
            role="dialog"
            aria-label="My saved permits"
            className="absolute bottom-full right-0 mb-3 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-slate-500">
                <Bookmark className="h-3.5 w-3.5 fill-sky-600 text-sky-600" aria-hidden />
                My saved permits
              </p>
              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                {saved.length}
              </span>
            </div>

            <ul className="max-h-80 overflow-y-auto">
              {saved.map((permit) => (
                <li
                  key={permit.slug}
                  className="flex items-center gap-2 border-b border-slate-100 px-4 py-2.5 last:border-b-0"
                >
                  <Link
                    href={permit.href}
                    onClick={() => setOpen(false)}
                    className="min-w-0 flex-1 truncate text-xs font-bold text-slate-700 hover:text-sky-700"
                  >
                    {permit.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setPendingRemoval(permit)}
                    aria-label={`Remove ${permit.name} from saved`}
                    className="rounded-full p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Bookmark className="h-3.5 w-3.5 fill-slate-500 text-slate-500" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>

            <div className="border-t border-slate-100 px-4 py-2.5">
              <Link
                href="/Saved?tab=permits"
                onClick={() => setOpen(false)}
                className="text-[11px] font-bold text-sky-600 hover:text-sky-800 hover:underline"
              >
                View all saved →
              </Link>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={`My saved permits, ${saved.length} saved`}
          className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 shadow-lg transition hover:border-sky-300 hover:shadow-md sm:px-4"
        >
          <Bookmark className="h-4 w-4 fill-sky-600 text-sky-600" aria-hidden />
          <span className="hidden sm:inline">My saved permits</span>
          <span className="rounded-full bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-700">
            {saved.length}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
              open ? "rotate-180" : ""
            }`}
            aria-hidden
          />
        </button>
      </div>

      <ConfirmDialog
        open={pendingRemoval !== null}
        title="Remove from saved?"
        body={
          pendingRemoval
            ? `Are you sure you want to remove “${pendingRemoval.name}” from your saved permits?`
            : ""
        }
        confirmLabel="Yes, remove"
        onConfirm={() => {
          if (pendingRemoval) toggleBookmark(pendingRemoval.slug);
          setPendingRemoval(null);
        }}
        onCancel={() => setPendingRemoval(null)}
      />
    </div>
  );
}
