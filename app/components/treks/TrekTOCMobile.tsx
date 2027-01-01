"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, List, Menu, X } from "lucide-react";
import { scrollToTrekSection, type TrekSectionLink } from "@/lib/trekSections";

/**
 * Mobile TOC: a sticky row of scrollable section tabs (active one underlined
 * and auto-centred) plus a drawer listing every section. The page behind is
 * locked while the drawer is open.
 */
export default function TrekTOCMobile({ sections }: { sections: TrekSectionLink[] }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string>(sections[0]?.id ?? "");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  // Track the section currently under the header.
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        let current = sections[0]?.id ?? "";
        for (const section of sections) {
          const element = document.getElementById(section.id);
          if (element && element.getBoundingClientRect().top <= 120) current = section.id;
        }
        setActive(current);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sections]);

  // Keep the active tab centred using horizontal scrolling only — scrollIntoView
  // would also scroll the page vertically and yank the hero away.
  const firstCentreRun = useRef(true);
  useEffect(() => {
    if (firstCentreRun.current) {
      firstCentreRun.current = false;
      return;
    }
    const strip = rowRef.current;
    if (!strip || strip.offsetParent === null) return;
    const tab = strip.querySelector<HTMLElement>(`[data-section="${active}"]`);
    if (!tab) return;
    const left = tab.offsetLeft - strip.clientWidth / 2 + tab.clientWidth / 2;
    strip.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  // Lock the page, trap focus, close on Escape.
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    const trigger = triggerRef.current;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;

      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      trigger?.focus();
    };
  }, [open]);

  const selectSection = (id: string) => {
    setOpen(false);
    requestAnimationFrame(() => scrollToTrekSection(id));
  };

  return (
    <div className="lg:hidden sticky top-16 z-40">
      <nav
        aria-label="On this page"
        className="border-b border-slate-200/70 bg-white/95 backdrop-blur"
      >
        <div className="flex items-center gap-1 px-2">
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={open}
            aria-controls="trek-toc-drawer"
            aria-label="Open all sections"
            className="flex h-11 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <Menu className="h-4 w-4" aria-hidden />
          </button>

          <div
            ref={rowRef}
            className="no-scrollbar flex flex-1 items-stretch gap-1 overflow-x-auto"
          >
            {sections.map((section) => {
              const isActive = section.id === active;
              return (
                <button
                  key={section.id}
                  type="button"
                  data-section={section.id}
                  onClick={() => scrollToTrekSection(section.id)}
                  aria-current={isActive ? "location" : undefined}
                  className={`relative shrink-0 whitespace-nowrap px-3 py-3 text-xs font-bold transition-colors ${
                    isActive ? "text-slate-900" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {section.label}
                  <span
                    className={`absolute inset-x-2 bottom-0 h-[2px] rounded-full transition-opacity ${
                      isActive ? "bg-sky-500 opacity-100" : "opacity-0"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open all sections"
            className="flex h-11 w-8 shrink-0 items-center justify-center text-slate-400"
          >
            <ChevronDown className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </nav>

      {open && (
        <div className="fixed inset-0 z-[70]">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
            aria-hidden
          />

          <div
            ref={panelRef}
            id="trek-toc-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="On this page"
            className="absolute left-0 top-0 flex h-full w-[280px] max-w-[85vw] flex-col bg-white shadow-2xl animate-in slide-in-from-left duration-200"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-3">
              <span className="text-sm font-black text-slate-900">On this page</span>
              <button
                ref={closeRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close contents"
                className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-2">
              <ul className="space-y-0.5">
                {sections.map((section) => {
                  const isActive = section.id === active;
                  return (
                    <li key={section.id}>
                      <button
                        type="button"
                        onClick={() => selectSection(section.id)}
                        aria-current={isActive ? "location" : undefined}
                        className={`w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition-colors ${
                          isActive ? "bg-sky-50 text-sky-700" : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        {section.label}
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-3 border-t border-slate-100 px-3 pt-3">
                <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
                  Nepal guides
                </p>
                <ul className="space-y-0.5 text-sm text-slate-600">
                  <li><Link href="/Nepal-Permits" className="block rounded-lg py-2 hover:text-sky-600">Permits &amp; guide rules</Link></li>
                  <li><Link href="/Treks" className="block rounded-lg py-2 hover:text-sky-600">All treks</Link></li>
                </ul>
              </div>
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}
