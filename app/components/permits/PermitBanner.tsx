import Image from "next/image";

/**
 * Optional wide context image for category/subcategory pages.
 * Renders nothing unless `imageSrc` is present, so seeding the image fields
 * on the Permit row is all that is needed to turn it on.
 */
export default function PermitBanner({
  src,
  alt,
  caption,
  credit,
  className = "",
}: {
  src: string | null | undefined;
  alt: string;
  caption?: string | null;
  credit?: string | null;
  className?: string;
}) {
  if (!src) return null;

  const meta = [caption, credit ? `Photo: ${credit}` : null].filter(Boolean).join(" · ");

  return (
    <figure className={className}>
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 sm:aspect-[16/5]">
        <Image
          src={src}
          alt={alt}
          fill
          sizes="(min-width: 1280px) 1200px, 100vw"
          className="object-cover"
        />
      </div>
      {meta && (
        <figcaption className="mt-2 text-xs leading-5 text-slate-500">{meta}</figcaption>
      )}
    </figure>
  );
}
