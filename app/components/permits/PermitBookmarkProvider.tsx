"use client";
import { createContext, useContext, useEffect, useState } from "react";

const PermitBookmarkContext = createContext<any>(undefined);

export function PermitBookmarkProvider({ children }: { children: React.ReactNode }) {
  const [savedPermitIds, setSavedPermitIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("mht_saved_permits");
    if (stored) try { setSavedPermitIds(JSON.parse(stored)); } catch (e) {}
    setLoaded(true);
  }, []);

  const toggleBookmark = (permitId: string) => {
    setSavedPermitIds((prev) => {
      const isSaved = prev.includes(permitId);
      const next = isSaved ? prev.filter((id) => id !== permitId) : [...prev, permitId];
      localStorage.setItem("mht_saved_permits", JSON.stringify(next));
      return next;
    });
  };

  const isBookmarked = (permitId: string) => savedPermitIds.includes(permitId);
  if (!loaded) return null;

  return <PermitBookmarkContext.Provider value={{ savedPermitIds, toggleBookmark, isBookmarked }}>{children}</PermitBookmarkContext.Provider>;
}

export function usePermitBookmarks() {
  const context = useContext(PermitBookmarkContext);
  if (!context) throw new Error("usePermitBookmarks must be used within PermitBookmarkProvider");
  return context;
}
