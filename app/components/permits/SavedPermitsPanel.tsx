"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, X } from "lucide-react";
import { usePermitBookmarks } from "./PermitBookmarkProvider";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";

export type SavedPermitOption = { slug: string; name: string; href: string };

type PendingRemoval =
  | { type: "one"; permit: SavedPermitOption }
  | { type: "all" }
  | null;

/** Compact "Your saved permits" card, shown only when something is bookmarked. */
export default function SavedPermitsPanel({ permits }: { permits: SavedPermitOption[] }) {
  const { savedPermitIds, toggleBookmark, clearAll, accountBacked } = usePermitBookmarks();
  const [pending, setPending] = useState<PendingRemoval>(null);
  const saved = permits.filter((permit) => savedPermitIds.includes(permit.slug));

  if (saved.length === 0) return null;

  const confirmRemoval = () => {
    if (!pending) return;
    if (pending.type === "one") toggleBookmark(pending.permit.slug);
    else clearAll();
    setPending(null);
  };

  return (
    <>
      <section aria-labelledby="saved-permits" className="px-3 py-3">
        <div className="rounded-2xl border border-sky-100 bg-sky-50/60 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="saved-permits"
              className="flex items-center gap-2 text-sm font-extrabold text-sky-900"
            >
              <Bookmark className="h-4 w-4 fill-sky-600 text-sky-600" aria-hidden />
              Your saved permits
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-sky-700">
                {saved.length}
              </span>
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] text-sky-800/70">
                {accountBacked ? "Saved to your account" : "Saved on this device"}
              </span>
              {saved.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPending({ type: "all" })}
                  className="text-[11px] font-extrabold text-red-600 hover:text-red-700 hover:underline"
                >
                  Clear all
                </button>
              )}
              <Link
                href="/Saved?tab=permits"
                className="text-[11px] font-extrabold text-sky-700 hover:text-sky-900 hover:underline"
              >
                View all →
              </Link>
            </div>
          </div>

          <ul className="flex flex-wrap gap-2">
            {saved.map((permit) => (
              <li
                key={permit.slug}
                className="flex items-center gap-1 rounded-full border border-sky-200 bg-white py-1 pl-3 pr-1"
              >
                <Link
                  href={permit.href}
                  className="text-xs font-bold text-slate-700 hover:text-sky-700"
                >
                  {permit.name}
                </Link>
                <button
                  type="button"
                  onClick={() => setPending({ type: "one", permit })}
                  aria-label={`Remove ${permit.name} from saved`}
                  className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.type === "all" ? "Clear all saved permits?" : "Remove this permit?"}
        body={
          pending?.type === "all"
            ? `Are you sure you want to remove all ${saved.length} saved permits?`
            : pending?.type === "one"
              ? `Are you sure you want to remove “${pending.permit.name}” from your saved permits?`
              : ""
        }
        confirmLabel={pending?.type === "all" ? "Yes, clear all" : "Yes, remove"}
        onConfirm={confirmRemoval}
        onCancel={() => setPending(null)}
      />
    </>
  );
}
