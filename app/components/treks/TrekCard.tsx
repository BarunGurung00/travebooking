"use client";

import { useState } from "react";
import Link from "next/link";
import { Star, Mountain } from "lucide-react";
import WishlistButton from "@/app/components/wishlist/WishlistButton";
import { difficultyColor } from "./constants";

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
};

export default function TrekCard({ poi, regionName }: TrekCardProps) {
  const href = `/Trek_Review-g${poi.geoId}-d${poi.poiId}-${poi.slug}`;
  const detail = poi.trekDetail;
  const imagePath = `/treks/${poi.slug}-1.webp`;
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className="group relative bg-white rounded-3xl overflow-hidden border border-slate-200 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300">
      <Link href={href} className="block">
        <div className="relative aspect-[16/10] bg-gradient-to-br from-slate-300 to-slate-500 overflow-hidden">
          {!imageFailed && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imagePath}
              alt={poi.name}
              className="w-full h-full object-cover"
              onError={() => setImageFailed(true)}
            />
          )}

          {/* Name overlay only when image missing/failed */}
          {imageFailed && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <span className="text-white text-2xl font-extrabold drop-shadow-lg px-4 text-center">
                {poi.name}
              </span>
            </div>
          )}

          <div className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-bold bg-white/95 text-slate-800 shadow">
            {regionName}
          </div>

          <div className="absolute inset-0 flex items-end justify-end p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <span className="px-3 py-1.5 rounded-full text-xs font-extrabold bg-slate-900/90 text-white shadow-lg">
              View trek →
            </span>
          </div>
        </div>
      </Link>

      <div className="absolute top-3 right-3 z-10">
        <WishlistButton poiId={poi.poiId} size="md" />
      </div>

      <Link href={href} className="block p-4">
        <h3 className="font-extrabold text-slate-900 text-base line-clamp-2 group-hover:text-sky-600 transition">
          {poi.name}
        </h3>

        {detail && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
            <span className="font-semibold">{detail.durationDays} days</span>
            <span>·</span>
            <span
              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${difficultyColor(detail.difficulty)}`}
            >
              {detail.difficulty}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-0.5">
              <Mountain className="w-3 h-3" />
              {detail.maxAltitudeM.toLocaleString()}m
            </span>
          </div>
        )}

        {poi.rating !== null && (
          <div className="mt-3 inline-flex items-center gap-1 text-sm">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span className="font-bold text-slate-900">{poi.rating.toFixed(1)}</span>
          </div>
        )}
      </Link>
    </div>
  );
}
