"use client";

import { useState } from "react";
import { DEFAULT_COVER } from "@/lib/planCover";

/**
 * The only place a plan image is rendered. Falls back to the bundled default
 * when the plan has no cover, or when the stored one fails to load.
 */
export default function PlanCover({
  src,
  alt,
  className = "",
  rounded = "rounded-xl",
}: {
  src?: string | null;
  alt: string;
  className?: string;
  rounded?: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = !src || failed ? DEFAULT_COVER : src;

  return (
    <div className={`shrink-0 overflow-hidden bg-slate-100 ${rounded} ${className}`}>
      <img
        src={resolved}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}
