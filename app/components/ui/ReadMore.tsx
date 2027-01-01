"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

type ReadMoreProps = {
  children: React.ReactNode;
  /** Typography / colour classes for the text block. */
  className?: string;
  /** Height while collapsed. Kept in `rem` so it tracks the text size. */
  collapsedClassName?: string;
};

/**
 * Single-stage clamp: shows the first few lines and a "Read more" toggle only
 * when the text actually overflows. Collapsed height is applied from the first
 * render, so there is no layout shift when the measurement lands.
 */
export default function ReadMore({
  children,
  className = "",
  collapsedClassName = "max-h-[7.5rem] sm:max-h-[11rem]",
}: ReadMoreProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || expanded) return;

    const measure = () => {
      setOverflowing(el.scrollHeight > el.clientHeight + 4);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener("resize", measure);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [expanded, children]);

  return (
    <div>
      <div className="relative">
        <div
          ref={ref}
          id={id}
          className={`${className} ${expanded ? "" : `${collapsedClassName} overflow-hidden`}`}
        >
          {children}
        </div>

        {!expanded && overflowing && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent" />
        )}
      </div>

      {overflowing && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          aria-controls={id}
          className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-sky-600 transition-colors hover:text-sky-700"
        >
          {expanded ? "Read less" : "Read more"}
          {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      )}
    </div>
  );
}
