"use client";

import * as Popover from "@radix-ui/react-popover";
import { StickyNote, Utensils, Bed, Plane, MapPin, Plus } from "lucide-react";

type AddBlockMenuProps = {
  onSelect: (type: "note" | "food" | "stay" | "transport" | "place") => void;
};

export default function AddBlockMenu({ onSelect }: AddBlockMenuProps) {
  const menuItems = [
    { type: "note", icon: <StickyNote className="w-5 h-5" />, label: "Note" },
    { type: "food", icon: <Utensils className="w-5 h-5" />, label: "Restaurant" },
    { type: "stay", icon: <Bed className="w-5 h-5" />, label: "Hotel" },
    { type: "transport", icon: <Plane className="w-5 h-5" />, label: "Transport" },
    { type: "place", icon: <MapPin className="w-5 h-5" />, label: "Place" },
  ];

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition w-full justify-start">
          <Plus className="w-4 h-4" /> Add Detail
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content 
          side="bottom" 
          align="start" 
          sideOffset={8}
          className="z-[999] bg-white rounded-2xl shadow-2xl border border-slate-300 p-2 flex gap-1 animate-in fade-in zoom-in-95 duration-200"
        >
          {menuItems.map((item) => (
            <div key={item.type} className="relative group">
              <button 
                onClick={() => onSelect(item.type as any)} 
                className="w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-500 transition"
              >
                {item.icon}
              </button>
              <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none transition">
                {item.label}
              </span>
            </div>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
