"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import PermitSearch, { type PopularPermit } from "./PermitSearch";
import PermitBackButton from "./PermitBackButton";

/**
 * Sticky permit search band under the site header. On the hub it shares the
 * blue hero colour so the search sits visually inside the hero; other permit
 * pages keep the neutral band.
 */
export default function PermitSearchBand({
  popularPermits,
}: {
  popularPermits: PopularPermit[];
}) {
  const pathname = usePathname();
  const isHub = pathname === "/Nepal-Permits";
  const bandRef = useRef<HTMLDivElement>(null);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);

  useEffect(() => {
    if (!isHub) return;

    const update = () => {
      const hero = document.getElementById("permits-hero");
      const band = bandRef.current;
      if (!hero || !band) {
        setScrolledPastHero(false);
        return;
      }
      setScrolledPastHero(
        hero.getBoundingClientRect().bottom <= band.getBoundingClientRect().bottom
      );
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [isHub]);

  const bandClass = isHub && !scrolledPastHero ? "bg-sky-700" : "bg-[#f8f9fa]";

  return (
    <div
      ref={bandRef}
      className={`sticky top-16 z-40 transition-colors duration-150 ${bandClass} ${
        isHub ? "" : "xl:hidden"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 sm:block">
          <PermitBackButton className="sm:hidden" />
          <div className="min-w-0 flex-1 sm:mx-auto sm:w-full sm:max-w-3xl">
            <PermitSearch popularPermits={popularPermits} />
          </div>
        </div>
      </div>
    </div>
  );
}
