"use client";

import { Heart } from "lucide-react";
import { useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useWishlist } from "./WishlistProvider";

/** Labelled save button used in the trek page's bottom action row. */
export default function SaveTrekButton({ poiId }: { poiId: number }) {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { isSaved, toggle } = useWishlist();
  const [working, setWorking] = useState(false);

  const saved = isSaved(poiId);

  async function handleClick() {
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }
    setWorking(true);
    await toggle(poiId);
    setWorking(false);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={working}
      aria-pressed={saved}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
        saved
          ? "border-rose-200 bg-rose-50 text-rose-600"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
      } ${working ? "opacity-60" : ""}`}
    >
      <Heart className={`h-3.5 w-3.5 ${saved ? "fill-rose-500 text-rose-500" : ""}`} aria-hidden />
      {saved ? "Saved" : "Save"}
    </button>
  );
}
