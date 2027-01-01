"use client";

import { useState } from "react";
import Link from "next/link";
import { MountainSnow } from "lucide-react";
import WishlistButton from "@/app/components/wishlist/WishlistButton";

type TrekCardProps = {
  poi: {
    poiId: number;
    geoId: number;
    slug: string;
    name: string;
    rating: number | null;
    trekDetail: {
      durationDays: number;
      difficulty: string;
      maxAltitudeM: number;
      accommodationType: string | null;
      requiredPermitSlugs: unknown;
    } | null;
  };
  regionName: string;
  coverImage?: string | null;
};

/** Difficulty shows as a single coloured dot beside its name. */
const DIFFICULTY_DOT: Record<string, string> = {
  Easy: "bg-emerald-500",
  Moderate: "bg-amber-500",
  Challenging: "bg-orange-500",
  Strenuous: "bg-rose-500",
};

export default function TrekCard({ poi, regionName, coverImage }: TrekCardProps) {
  const href = `/Trek_Review-g${poi.geoId}-d${poi.poiId}-${poi.slug}`;
  const detail = poi.trekDetail;
  const imagePath = coverImage ?? `/treks/${poi.slug}-1.webp`;
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="group relative rounded-xl transition-shadow duration-300 hover:shadow-[0_12px_32px_-14px_rgba(15,23,42,0.28)]">
      {/* Photo */}
      <Link href={href} className="block">
        <div className="relative aspect-[16/10] overflow-hidden rounded-t-xl rounded-b-md bg-gradient-to-br from-slate-300 to-slate-500">
          {!imageFailed && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imagePath}
              alt={poi.name}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              onError={() => setImageFailed(true)}
            />
          )}

          {imageFailed && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-white text-xl font-extrabold drop-shadow-lg px-4 text-center">
                {poi.name}
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Heart — smaller, no white disc */}
      <div className="absolute top-2.5 right-2.5 z-10">
        <WishlistButton poiId={poi.poiId} size="sm" />
      </div>

      {/* Info — sits on the page, no card background */}
      <Link href={href} className="block px-1 pt-3 pb-1">
        <h3 className="text-[13px] sm:text-[15px] font-extrabold leading-snug text-slate-900 line-clamp-2 group-hover:text-sky-700 transition-colors">
          {poi.name}
        </h3>

        <p className="mt-1 flex items-center gap-x-1.5 text-[11.5px] sm:text-[12.5px] leading-relaxed text-slate-500 truncate">
          <span className="truncate">
            <span className="text-slate-400">Region:</span>{" "}
            <span className="font-semibold">{regionName}</span>
          </span>
          {detail && (
            <>
              <span className="text-slate-300 shrink-0">·</span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <span className={`w-1.5 h-1.5 rounded-full ${DIFFICULTY_DOT[detail.difficulty] ?? "bg-slate-400"}`} />
                <span className="font-semibold text-slate-600">{detail.difficulty}</span>
              </span>
            </>
          )}
        </p>

        {detail && (
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] sm:text-[12.5px] text-slate-600">
            <span>
              <span className="text-slate-400">Duration:</span>{" "}
              <span className="font-semibold">{detail.durationDays} days</span>
            </span>
            <span className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-0.5">
              <MountainSnow className="w-3 h-3 text-slate-400" />
              <span className="font-semibold">{detail.maxAltitudeM.toLocaleString()} m</span>
            </span>
          </div>
        )}
      </Link>
    </div>
  );
}
