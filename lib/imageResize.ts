"use client";

/**
 * Client-side downscale before storing an uploaded cover.
 * Keeps the data URL small enough for a JSON PUT and a MEDIUMTEXT column,
 * and avoids shipping a 12MP phone photo into the database.
 */
export async function fileToCoverDataUrl(
  file: File,
  maxSize = 1200,
  quality = 0.82
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that image"));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available");
    ctx.drawImage(img, 0, 0, width, height);

    // JPEG keeps phone photos ~10x smaller than PNG for the same look
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
