"use client";

import { useState } from "react";
import Link from "next/link";

/**
 * Minimal connected-permit / connected-trek card: photo, title, one-line note.
 */
export default function ConnectedCard({
  href,
  name,
  summary,
  imageSrc,
}: {
  href: string;
  name: string;
  summary: string;
  imageSrc: string | null;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(imageSrc) && !imageFailed;

  return (
    <Link
      href={href}
      className="group block overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300"
    >
      {showImage ? (
        <img
          src={imageSrc ?? ""}
          alt={name}
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="aspect-[16/10] w-full object-cover"
        />
      ) : (
        <div className="aspect-[16/10] w-full bg-gradient-to-br from-slate-100 to-slate-200" />
      )}
      <div className="p-3">
        <h3
          title={name}
          className="line-clamp-1 text-sm font-semibold text-slate-900 group-hover:text-sky-700"
        >
          {name}
        </h3>
        <p className="mt-1 line-clamp-2 text-xs text-slate-500">{summary}</p>
      </div>
    </Link>
  );
}
