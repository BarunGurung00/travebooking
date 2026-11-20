/**
 * Last-resort destination photo: the lead image of the place's Wikipedia page.
 * Used only when we have neither a bundled photo nor a region match, so an
 * obscure village still gets something relevant. One cheap call, short timeout.
 */
export async function wikipediaImageFor(title: string): Promise<string | null> {
  if (!title?.trim()) return null;

  try {
    const url =
      `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title.trim())}` +
      `&prop=pageimages&piprop=original&pithumbsize=1200&format=json&origin=*&redirects=1`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    const data = await res.json();

    const pages = Object.values(data?.query?.pages ?? {}) as any[];
    const original = pages[0]?.original?.source;
    const thumb = pages[0]?.thumbnail?.source;

    const candidate = typeof original === "string" ? original : typeof thumb === "string" ? thumb : null;
    if (!candidate) return null;

    // Only keep URLs that actually resolve — otherwise the card flickers
    try {
      const head = await fetch(candidate, { method: "HEAD", signal: AbortSignal.timeout(1200) });
      return head.ok ? candidate : null;
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}
