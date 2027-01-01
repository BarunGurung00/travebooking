import Image from "next/image";
import Link from "next/link";
import PermitBookmarkButton from "./PermitBookmarkButton";
import type { PermitPhotoCardData } from "@/lib/permitDisplay";

/**
 * Photo-first permit card for the hub directory: the photo fills the card,
 * the bookmark (heart) sits top-right, and the name + facts sit over a dark
 * gradient at the bottom. The whole card links to the permit page.
 */
export default function PermitDirectoryCard({ permit }: { permit: PermitPhotoCardData }) {
  return (
    <article className="group relative aspect-[4/5] w-[240px] shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:w-[280px]">
      <Link href={permit.href} className="relative block h-full">
        <Image
          src={permit.imageSrc}
          alt={permit.imageAlt ?? permit.name}
          fill
          sizes="(min-width: 640px) 280px, 240px"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent"
          aria-hidden
        />

        <div className="absolute inset-x-0 bottom-0 p-4">
          <p className="text-[10px] font-black uppercase tracking-wider text-white/70">
            {permit.categoryName}
          </p>
          <h3 className="mt-0.5 text-base font-extrabold leading-tight text-white">
            {permit.name}
          </h3>
          {permit.description && (
            <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-white/75">
              {permit.description}
            </p>
          )}
          {(permit.fee || permit.validity) && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-white/85">
              {permit.fee && <span>{permit.fee}</span>}
              {permit.validity && <span>{permit.validity}</span>}
            </div>
          )}
          {permit.imageCredit && (
            <p className="mt-1 text-[10px] text-white/60">Photo: {permit.imageCredit}</p>
          )}
        </div>
      </Link>

      <div className="absolute right-3 top-3 z-10">
        <PermitBookmarkButton permitId={permit.slug} icon="heart" showTooltip={false} />
      </div>
    </article>
  );
}
