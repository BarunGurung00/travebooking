"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Info, X } from "lucide-react";

/**
 * Small click-to-open info popover used beside permit terms (Cost, Validity,
 * Arranged by, SAARC). The panel is portalled to the document body with fixed
 * positioning so overflow-hidden cards and following sections cannot clip it.
 */
export default function PermitInfoTip({
  label,
  children,
  align = "left",
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  align?: "left" | "right";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLSpanElement>(null);
  const panelId = useId();

  const updatePosition = useCallback(() => {
    const button = buttonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const width = Math.min(window.innerWidth < 640 ? 320 : 384, window.innerWidth - 32);
    const preferredLeft = align === "right" ? rect.right - width : rect.left;
    const left = Math.min(
      Math.max(16, preferredLeft),
      Math.max(16, window.innerWidth - width - 16)
    );
    const top = rect.bottom + 8;

    setPosition({
      top,
      left,
      width,
      maxHeight: Math.max(140, window.innerHeight - top - 16),
    });
  }, [align]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (wrapperRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onViewportChange = () => updatePosition();

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open, updatePosition]);

  return (
    <span ref={wrapperRef} className={`relative inline-flex align-middle ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!open) updatePosition();
          setOpen((value) => !value);
        }}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`More info: ${label}`}
        className="flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition-colors hover:text-sky-600"
      >
        <Info className="h-3.5 w-3.5" aria-hidden />
      </button>

      {open &&
        position &&
        createPortal(
          <span
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label={label}
            style={{
              top: position.top,
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
            }}
            className="fixed z-[90] block overflow-y-auto rounded-xl border border-slate-200 bg-white p-3.5 text-left shadow-lg sm:p-4"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close info"
              className="absolute right-1.5 top-1.5 rounded-full p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
            <span className="block pr-5 text-[11px] font-black uppercase tracking-wide text-slate-400">
              {label}
            </span>
            <span className="mt-1.5 block text-xs leading-5 text-slate-500 [&_strong]:font-bold [&_strong]:text-[13px] [&_strong]:text-slate-900">
              {children}
            </span>
          </span>,
          document.body
        )}
    </span>
  );
}
