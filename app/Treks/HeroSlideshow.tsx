"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/**
 * Full-bleed hero for /Treks: five photos crossfade with a slow zoom, a search
 * pill overlaps the bottom edge, and a compact control bar sits to its right.
 */

const SLIDES = [
  { src: "/images/hero/hero-1.webp", alt: "Himalayan trail in Nepal" },
  { src: "/images/hero/hero-2.webp", alt: "Snow peaks above the trail" },
  { src: "/images/hero/hero-3.webp", alt: "Trekking through the high valleys" },
  { src: "/images/hero/hero-4.webp", alt: "Ridge line at dawn" },
  { src: "/images/hero/hero-5.webp", alt: "Sunrise over the Himalaya" },
];

const DURATION = 6000;
const TICK = 100;

export default function HeroSlideshow({ count }: { count: number }) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(true);
  // Apply the active slide's zoom on the frame after mount, so the first photo
  // animates exactly like the rest instead of appearing frozen at its end state.
  const [mounted, setMounted] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const goTo = useCallback((i: number) => {
    setIndex(i);
    setProgress(0);
  }, []);

  // No autoplay when the visitor prefers reduced motion
  useEffect(() => {
    // Reading the media query after mount avoids a hydration mismatch; this is
    // an external-system sync, so the setState-in-effect rule is expected here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => {
      setProgress((p) => {
        if (p + TICK >= DURATION) {
          setIndex((i) => (i + 1) % SLIDES.length);
          return 0;
        }
        return p + TICK;
      });
    }, TICK);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing]);

  // Pause while the tab is hidden
  useEffect(() => {
    const onVisibility = () => setPlaying(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <section className="relative h-[68dvh] sm:h-[calc(100dvh-64px)] bg-slate-900 -mt-16">
      <div className="absolute inset-0 overflow-hidden">
      {/* Slides */}
      {SLIDES.map((slide, i) => (
        <img
          key={slide.src}
          src={slide.src}
          alt={slide.alt}
          fetchPriority={i === 0 ? "high" : "low"}
          className={`absolute inset-0 w-full h-full object-cover ease-out ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
          style={{
            transform: i === index && mounted ? "scale(1.08)" : "scale(1)",
            transitionProperty: "opacity, transform",
            transitionDuration: "900ms, 7000ms",
            transitionTimingFunction: "ease-out, linear",
          }}
        />
      ))}

      {/* Legibility gradient — also keeps the transparent header readable */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/25 to-black/75" />
      </div>

      {/* Headline */}
      <div className="relative h-full max-w-7xl mx-auto px-5 sm:px-6 lg:px-8 flex flex-col justify-center items-center text-center pb-40 sm:pb-48 pt-20 sm:pt-24">
        <span className="text-[13px] sm:text-sm font-extrabold uppercase tracking-[0.28em] text-white/90 mb-3 drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
          Nepal
        </span>
        <h1 className="text-[30px] leading-tight sm:text-6xl font-bold tracking-tight text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.5)]">
          Treks &amp; hikes in Nepal
        </h1>
        <p className="mt-3 text-[13px] sm:text-base font-semibold text-white/90 max-w-xl drop-shadow-[0_1px_8px_rgba(0,0,0,0.55)]">
          {count} curated routes · 4 to 21 days · permits, seasons and teahouses explained.
        </p>
      </div>

      {/* Slideshow controls */}
      <div className="absolute right-4 sm:right-8 bottom-6 sm:bottom-8 z-40">
        <div
          className="hidden sm:flex items-center gap-2"
          onMouseEnter={() => setPlaying(false)}
          onMouseLeave={() => setPlaying(true)}
        >
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause slideshow" : "Play slideshow"}
            className="w-8 h-8 flex items-center justify-center text-white drop-shadow-[0_1px_6px_rgba(0,0,0,0.65)] hover:opacity-70 transition"
          >
            {playing ? <Pause className="w-5 h-5" fill="currentColor" /> : <Play className="w-5 h-5" fill="currentColor" />}
          </button>

          <div className="flex items-center gap-1">
            {SLIDES.map((s, i) => (
              <button
                key={s.src}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Photo ${i + 1}`}
                className="relative h-4 w-7 flex items-center group/step"
              >
                <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] rounded-full bg-white/45 overflow-hidden">
                <span
                  className="absolute inset-y-0 left-0 bg-white rounded-full"
                  style={{
                    width: i < index ? "100%" : i === index ? `${(progress / DURATION) * 100}%` : "0%",
                  }}
                />
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
