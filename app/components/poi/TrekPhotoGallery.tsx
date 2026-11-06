"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";

export default function TrekPhotoGallery({ slug, name }: { slug: string; name: string }) {
  const [available, setAvailable] = useState<number[]>([]);
  const [current, setCurrent] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const candidates = [1, 2, 3, 4, 5, 6];
    const found: number[] = [];

    Promise.all(
      candidates.map(
        (n) =>
          new Promise<void>((resolve) => {
            const probe = new window.Image();
            probe.onload = () => { found.push(n); resolve(); };
            probe.onerror = () => resolve();
            probe.src = `/treks/${slug}-${n}.webp`;
          })
      )
    ).then(() => {
      if (!cancelled) {
        const sorted = found.sort();
        setAvailable(sorted);
        if (sorted.length > 0) setCurrent(sorted[0]);
        setLoaded(true);

        // Preload all images immediately to prevent "ghosting" when clicking next
        sorted.forEach((n) => {
          const img = new window.Image();
          img.src = `/treks/${slug}-${n}.webp`;
        });
      }
    });
    return () => { cancelled = true; };
  }, [slug]);

  const prev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const idx = available.indexOf(current);
    setCurrent(available[(idx - 1 + available.length) % available.length]);
  };
  const next = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    const idx = available.indexOf(current);
    setCurrent(available[(idx + 1) % available.length]);
  };

  const idx = available.indexOf(current);

  if (loaded && available.length === 0) {
    return (
      <div className="absolute inset-0 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: `url('https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1920&q=80')` }} />
    );
  }

  return (
    <div className={`transition-all duration-300 ${expanded ? "fixed inset-0 z-50 bg-slate-900/95 flex items-center justify-center backdrop-blur-sm" : "absolute inset-0"}`}>

      {/* Background / Main Image */}
      <div className="relative w-full h-full opacity-100">
        {available.map((n) => (
          <img
            key={n}
            src={`/treks/${slug}-${n}.webp`}
            alt={`${name} photo ${n}`}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${current === n ? "opacity-100" : "opacity-0"} ${expanded ? "!object-contain p-4 sm:p-12" : ""}`}
          />
        ))}
      </div>

      {/* Cinematic Dark Gradient for Text Readability (only when not expanded) */}
      {!expanded && (
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/10 to-transparent pointer-events-none" />
      )}

      {/* Trigger Button (only when not expanded) */}
      {!expanded && loaded && available.length > 0 && (
        <button
          onClick={() => setExpanded(true)}
          className="absolute bottom-6 right-6 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white text-xs font-bold transition shadow-lg"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          View Gallery {available.length > 1 && `(${idx + 1}/${available.length})`}
        </button>
      )}

      {/* Expanded Controls */}
      {expanded && (
        <>
          <button onClick={() => setExpanded(false)} className="absolute top-6 right-6 z-50 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white backdrop-blur transition">
            <X className="w-6 h-6" />
          </button>

          {available.length > 1 && (
            <>
              <button onClick={prev} className="absolute left-6 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white backdrop-blur transition">
                <ChevronLeft className="w-8 h-8" />
              </button>
              <button onClick={next} className="absolute right-6 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white backdrop-blur transition">
                <ChevronRight className="w-8 h-8" />
              </button>
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-black/50 rounded-full text-white text-sm font-bold backdrop-blur">
                {idx + 1} / {available.length}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
