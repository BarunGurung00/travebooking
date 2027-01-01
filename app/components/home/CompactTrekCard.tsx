import Image from "next/image";
import Link from "next/link";
import WishlistButton from "@/app/components/wishlist/WishlistButton";
import { trekHref, trekImage, type HomeTrek } from "./trekCardData";

export default function CompactTrekCard({
  trek,
  regionName,
  badge,
}: {
  trek: HomeTrek;
  regionName: string;
  badge?: string;
}) {
  const detail = trek.trekDetail;
  if (!detail) return null;

  return (
    <article className="group relative">
      <Link href={trekHref(trek)} className="block">
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-200">
          <Image
            src={trekImage(trek)}
            alt={trek.name}
            fill
            sizes="(min-width: 1024px) 25vw, 50vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
          {badge && (
            <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-700 backdrop-blur">
              {badge}
            </span>
          )}
        </div>

        <div className="pt-2">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
            {regionName}
          </p>
          <h3 className="mt-0.5 text-[14px] font-bold leading-snug text-slate-900 line-clamp-2 group-hover:text-sky-700 sm:text-[15px]">
            {trek.name}
          </h3>
          <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
            {detail.durationDays} days · {detail.maxAltitudeM.toLocaleString()} m ·{" "}
            {detail.difficulty}
          </p>
        </div>
      </Link>

      <div className="absolute right-2 top-2">
        <WishlistButton poiId={trek.poiId} size="sm" />
      </div>
    </article>
  );
}
