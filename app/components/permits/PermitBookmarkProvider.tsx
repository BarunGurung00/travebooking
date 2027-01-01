"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useSession } from "next-auth/react";

/**
 * Saved permits are keyed by permit slug in the UI: that is what
 * `TrekDetail.requiredPermitSlugs` and PermitFinder already hand us, and
 * `SavedPermit` rows resolve the same slug to a permit id on the server.
 *
 * Anonymous visitors: the list lives in `localStorage` only.
 * Signed-in visitors: the DB is truth. The local list is merged into the
 * account once per session and then replaced by the server list, so bookmarks
 * made before signing in are never lost.
 */
const STORAGE_KEY = "mht_saved_permits";

type PermitBookmarkValue = {
  savedPermitIds: string[];
  toggleBookmark: (permitSlug: string) => void;
  isBookmarked: (permitSlug: string) => boolean;
  /** Adds only the permits not already saved; returns how many were added. */
  saveMany: (permitSlugs: string[]) => number;
  /** Removes every saved permit (account + local cache). */
  clearAll: () => void;
  /** True once the local cache has been read on the client. */
  ready: boolean;
  /** True when bookmarks are stored on the account (not just this device). */
  accountBacked: boolean;
};

const PermitBookmarkContext = createContext<PermitBookmarkValue | undefined>(undefined);

function readLocal(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((value): value is string => typeof value === "string"))
    );
  } catch {
    return [];
  }
}

function writeLocal(ids: string[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Private mode / blocked storage: keep the in-memory list only.
  }
}

type SavedPermitResponse = { items?: Array<{ slug?: unknown }> };

function slugsFrom(items: SavedPermitResponse["items"]): string[] {
  if (!Array.isArray(items)) return [];
  return Array.from(
    new Set(
      items
        .map((item) => item?.slug)
        .filter((slug): slug is string => typeof slug === "string" && slug.length > 0)
    )
  );
}

/** POST slugs to the account; resolves to the full saved list, or null on failure. */
async function postSaved(body: Record<string, unknown>): Promise<string[] | null> {
  const res = await fetch("/api/permits/saved", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return null;
  return slugsFrom(((await res.json()) as SavedPermitResponse).items);
}

export function PermitBookmarkProvider({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const [savedPermitIds, setSavedPermitIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const mergedFor = useRef(false);

  // Read the anonymous cache after mount (localStorage is client-only).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSavedPermitIds(readLocal());
    setReady(true);
  }, []);

  const persist = useCallback((ids: string[]) => {
    setSavedPermitIds(ids);
    writeLocal(ids);
  }, []);

  // On sign-in: push this device's bookmarks to the account, then load the
  // account list (which may include permits saved on other devices).
  useEffect(() => {
    if (!ready) return;
    if (status === "unauthenticated") {
      mergedFor.current = false;
      return;
    }
    if (status !== "authenticated" || mergedFor.current) return;

    mergedFor.current = true;
    const local = readLocal();

    (async () => {
      try {
        let slugs = local.length > 0 ? await postSaved({ slugs: local }) : null;
        if (slugs === null) {
          const res = await fetch("/api/permits/saved");
          if (!res.ok) return;
          slugs = slugsFrom(((await res.json()) as SavedPermitResponse).items);
        }
        persist(slugs);
      } catch {
        // Network failure: keep the local cache; it re-syncs on the next visit.
        mergedFor.current = false;
      }
    })();
  }, [ready, status, persist]);

  const revert = useCallback(
    (slug: string, saved: boolean) => {
      const current = readLocal();
      const next = saved
        ? current.includes(slug)
          ? current
          : [...current, slug]
        : current.filter((id) => id !== slug);
      persist(next);
    },
    [persist]
  );

  const toggleBookmark = useCallback(
    (permitSlug: string) => {
      const slug = permitSlug?.trim();
      if (!slug) return;

      const wasSaved = savedPermitIds.includes(slug);
      const next = wasSaved
        ? savedPermitIds.filter((id) => id !== slug)
        : [...savedPermitIds, slug];
      persist(next);

      if (status !== "authenticated") return;

      const request = wasSaved
        ? fetch(`/api/permits/saved/${encodeURIComponent(slug)}`, { method: "DELETE" })
        : fetch("/api/permits/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug }),
          });

      request
        .then((res) => {
          if (!res.ok) throw new Error("save failed");
        })
        .catch(() => revert(slug, wasSaved));
    },
    [savedPermitIds, status, persist, revert]
  );

  const isBookmarked = useCallback(
    (permitSlug: string) => savedPermitIds.includes(permitSlug),
    [savedPermitIds]
  );

  const clearAll = useCallback(() => {
    persist([]);

    if (status !== "authenticated") return;

    fetch("/api/permits/saved", { method: "DELETE" })
      .then((res) => {
        if (!res.ok) throw new Error("clear failed");
      })
      .catch(async () => {
        // Keep the UI truthful: reload what the server still has.
        try {
          const res = await fetch("/api/permits/saved");
          if (res.ok) {
            persist(slugsFrom(((await res.json()) as SavedPermitResponse).items));
          }
        } catch {
          // Offline: the next visit reconciles against the account.
        }
      });
  }, [status, persist]);

  const saveMany = useCallback(
    (permitSlugs: string[]) => {
      const unique = Array.from(new Set(permitSlugs.filter((slug) => Boolean(slug))));
      const missing = unique.filter((slug) => !savedPermitIds.includes(slug));
      if (missing.length === 0) return 0;

      persist([...savedPermitIds, ...missing]);

      if (status === "authenticated") {
        postSaved({ slugs: missing })
          .then((slugs) => {
            if (slugs) persist(slugs);
          })
          .catch(() => revert(missing[0], true));
      }

      return missing.length;
    },
    [savedPermitIds, status, persist, revert]
  );

  return (
    <PermitBookmarkContext.Provider
      value={{
        savedPermitIds,
        toggleBookmark,
        isBookmarked,
        saveMany,
        clearAll,
        ready,
        accountBacked: status === "authenticated",
      }}
    >
      {children}
    </PermitBookmarkContext.Provider>
  );
}

export function usePermitBookmarks() {
  const context = useContext(PermitBookmarkContext);
  if (!context) throw new Error("usePermitBookmarks must be used within PermitBookmarkProvider");
  return context;
}
