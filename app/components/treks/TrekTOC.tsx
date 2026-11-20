"use client";

import { List } from "lucide-react";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "start-end", label: "Start & End" },
  { id: "seasons", label: "Best Time to Trek" },
  { id: "route", label: "Route Summary" },
  { id: "itinerary", label: "Day-by-Day Itinerary" },
  { id: "costs", label: "Costs & Budget" },
  { id: "training", label: "Difficulty & Training" },
  { id: "packing", label: "Packing & Food" },
  { id: "safety", label: "Safety & Altitude" },
  { id: "faqs", label: "Logistics & FAQs" },
];

export default function TrekTOC() {
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      // Offset by 100px to account for the sticky header
      const y = element.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
      <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2 uppercase tracking-wide">
        <List className="w-4 h-4 text-slate-500" /> On this page
      </h3>
      <ul className="space-y-1.5 text-sm text-slate-600">
        {SECTIONS.map((section) => (
          <li key={section.id}>
            <button
              onClick={() => scrollToSection(section.id)}
              className="hover:text-sky-600 hover:underline transition-colors text-left"
            >
              {section.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
