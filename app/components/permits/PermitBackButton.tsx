"use client";

import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

function fallbackParent(pathname: string): string {
  const parts = pathname.split("/").filter(Boolean);
  if (parts[0] !== "Nepal-Permits") return "/Nepal-Permits";
  if (parts.length <= 1) return "/";
  return `/${parts.slice(0, -1).join("/")}`;
}

/** Sticky back button: browser history first, parent route if there is none. */
export default function PermitBackButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const pathname = usePathname() ?? "";

  // Not on the permits hub; the back button is for category/subcategory/permit pages.
  if (pathname === "/Nepal-Permits") return null;

  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallbackParent(pathname));
      }}
      aria-label="Go back"
      title="Go back"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm transition-colors hover:border-sky-300 hover:text-sky-700 ${className}`}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
    </button>
  );
}
