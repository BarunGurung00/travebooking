"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Bookmark, Heart, LogIn, X } from "lucide-react";
import WishlistCard from "@/app/components/wishlist/WishlistCard";
import { usePermitBookmarks } from "@/app/components/permits/PermitBookmarkProvider";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";

export type SavedTrekItem = {
  id: number;
  poiId: number;
  name: string;
  slug: string;
  category: string;
  price: number | null;
  rating: number | null;
  geoName: string;
  url: string;
  savedAt: string;
};

export type SavedPermitOption = {
  slug: string;
  name: string;
  href: string;
  categoryName: string;
  subcategoryName: string;
};

type TabKey = "treks" | "permits";

const TABS: { key: TabKey; label: string }[] = [
  { key: "treks", label: "Treks & Places" },
  { key: "permits", label: "Permits" },
];

export default function SavedTabs({
  items,
  permitOptions,
  loggedIn,
  initialTab,
}: {
  items: SavedTrekItem[];
  permitOptions: SavedPermitOption[];
  loggedIn: boolean;
  initialTab?: string;
}) {
  const [tab, setTab] = useState<TabKey>(initialTab === "permits" ? "permits" : "treks");
  const [pendingRemoval, setPendingRemoval] = useState<SavedPermitOption | null>(null);
  const { savedPermitIds, toggleBookmark, accountBacked } = usePermitBookmarks();

  const permitsBySlug = useMemo(
    () => new Map(permitOptions.map((permit) => [permit.slug, permit])),
    [permitOptions]
  );
  const savedPermits = savedPermitIds
    .map((slug) => permitsBySlug.get(slug))
    .filter((permit): permit is SavedPermitOption => Boolean(permit));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-black text-slate-900">Saved</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Treks, places and permits you bookmarked — in one place.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Saved content"
        className="mb-6 inline-flex rounded-full border border-slate-200 bg-white p-1"
      >
        {TABS.map((item) => {
          const count = item.key === "treks" ? items.length : savedPermits.length;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold transition-colors ${
                active ? "bg-sky-600 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.key === "treks" ? (
                <Heart className={`h-3.5 w-3.5 ${active ? "fill-white" : ""}`} aria-hidden />
              ) : (
                <Bookmark className={`h-3.5 w-3.5 ${active ? "fill-white" : ""}`} aria-hidden />
              )}
              {item.label}
              <span
                className={`rounded-full px-1.5 text-[11px] font-extrabold ${
                  active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {tab === "treks" && (
        <div role="tabpanel" aria-label="Saved treks and places">
          {!loggedIn ? (
            <LoginPrompt
              title="Log in to see your saved treks"
              body="Your treks and places are stored on your account, so they follow you across devices."
              callbackUrl="/Saved"
            />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Heart className="h-10 w-10 text-slate-300" aria-hidden />}
              title="Nothing saved yet"
              body="Bookmark treks and places you want to come back to."
              primary={{ href: "/Treks", label: "Explore treks" }}
              secondary={{ href: "/Nepal-Permits", label: "Browse permits" }}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <WishlistCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "permits" && (
        <div role="tabpanel" aria-label="Saved permits">
          <p className="mb-4 text-xs text-slate-500">
            {accountBacked
              ? "Synced to your account."
              : loggedIn
                ? "Loading your saved permits…"
                : "Saved on this device — log in to keep them across devices."}{" "}
            {!accountBacked && !loggedIn && (
              <Link href="/login?callbackUrl=/Saved%3Ftab%3Dpermits" className="font-bold text-sky-700 hover:underline">
                Log in
              </Link>
            )}
          </p>

          {savedPermits.length === 0 ? (
            <EmptyState
              icon={<Bookmark className="h-10 w-10 text-slate-300" aria-hidden />}
              title="No saved permits yet"
              body="Use the bookmark button on a permit page to keep it here."
              primary={{ href: "/Nepal-Permits", label: "Browse permits" }}
            />
          ) : (
            <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {savedPermits.map((permit) => (
                <li
                  key={permit.slug}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
                >
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    {permit.categoryName}
                    {permit.subcategoryName ? ` · ${permit.subcategoryName}` : ""}
                  </p>
                  <Link
                    href={permit.href}
                    className="mt-1.5 text-base font-extrabold leading-tight text-slate-900 hover:text-sky-700"
                  >
                    {permit.name}
                  </Link>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <Link
                      href={permit.href}
                      className="text-xs font-bold text-sky-600 hover:text-sky-800"
                    >
                      View permit →
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPendingRemoval(permit)}
                      aria-label={`Remove ${permit.name} from saved`}
                      className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ConfirmDialog
        open={pendingRemoval !== null}
        title="Remove this permit?"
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

function LoginPrompt({
  title,
  body,
  callbackUrl,
}: {
  title: string;
  body: string;
  callbackUrl: string;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <LogIn className="mx-auto mb-4 h-10 w-10 text-slate-300" aria-hidden />
      <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{body}</p>
      <Link
        href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`}
        className="mt-6 inline-block rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-sky-700"
      >
        Log in
      </Link>
    </div>
  );
}

function EmptyState({
  icon,
  title,
  body,
  primary,
  secondary,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <div className="mb-4 flex justify-center">{icon}</div>
      <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{body}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={primary.href}
          className="inline-block rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-extrabold text-white transition-colors hover:bg-sky-700"
        >
          {primary.label}
        </Link>
        {secondary && (
          <Link
            href={secondary.href}
            className="inline-block rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-extrabold text-slate-700 transition-colors hover:bg-slate-50"
          >
            {secondary.label}
          </Link>
        )}
      </div>
    </div>
  );
}
