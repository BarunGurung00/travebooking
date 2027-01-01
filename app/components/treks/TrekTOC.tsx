"use client";

import { useEffect, useState } from "react";
import { List } from "lucide-react";
import { scrollToTrekSection, type TrekSectionLink } from "@/lib/trekSections";

export default function TrekTOC({ sections }: { sections: TrekSectionLink[] }) {
  const [active, setActive] = useState<string>(sections[0]?.id ?? "");

  // Highlight the section currently under the sticky header.
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        let current = sections[0]?.id ?? "";
        for (const section of sections) {
          const element = document.getElementById(section.id);
          if (element && element.getBoundingClientRect().top <= 130) current = section.id;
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

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2 uppercase tracking-wide">
        <List className="w-4 h-4 text-slate-500" /> On this page
      </h3>
      <ul className="space-y-1.5 text-sm text-slate-600">
        {sections.map((section) => {
          const isActive = section.id === active;
          return (
            <li key={section.id}>
              <button
                onClick={() => scrollToTrekSection(section.id)}
                aria-current={isActive ? "location" : undefined}
                className={`w-full border-l-2 py-0.5 pl-2 text-left transition-colors ${
                  isActive
                    ? "border-sky-500 font-bold text-sky-700"
                    : "border-transparent hover:text-sky-600"
                }`}
              >
                {section.label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
