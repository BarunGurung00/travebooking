/**
 * Stop imagery.
 *
 * Our own photo library is small, so every stop falls back through:
 *   1. a cached photo URL stored on the block (Wikimedia, set server-side)
 *   2. a Mapbox static thumbnail of the exact coordinates  ← always works
 *   3. the region photo used by the rest of the app
 */

export function mapboxThumb(
  lat: number,
  lng: number,
  width = 240,
  height = 180
): string | null {
  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  if (!token || typeof lat !== "number" || typeof lng !== "number") return null;
  const pin = `pin-s+0284c7(${lng},${lat})`;
  return (
    `https://api.mapbox.com/styles/v1/mapbox/outdoors-v12/static/${pin}/` +
    `${lng},${lat},13,0/${width}x${height}@2x?access_token=${token}`
  );
}

export function stopImage(opts: {
  image?: string | null;
  lat?: number | null;
  lng?: number | null;
  fallback: string;
}): string {
  if (opts.image && (/^https?:\/\//.test(opts.image) || opts.image.startsWith("/"))) return opts.image;
  if (typeof opts.lat === "number" && typeof opts.lng === "number") {
    const thumb = mapboxThumb(opts.lat, opts.lng);
    if (thumb) return thumb;
  }
  return opts.fallback;
}
