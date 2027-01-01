import {
  BedDouble,
  BatteryCharging,
  Droplets,
  Info,
  ShoppingBasket,
  UtensilsCrossed,
  Wifi,
} from "lucide-react";
import type { AccommodationData } from "@/lib/trekSections";
import SectionEmpty from "@/app/components/ui/SectionEmpty";

const ICONS: Record<string, typeof BedDouble> = {
  bed: BedDouble,
  food: UtensilsCrossed,
  water: Droplets,
  power: BatteryCharging,
  wifi: Wifi,
  resupply: ShoppingBasket,
};

/** "Accommodation, Food & Connectivity" — teahouse reality, power, coverage. */
export default function AccommodationSection({ data }: { data: AccommodationData | null }) {
  return (
    <div id="accommodation" className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="text-xl font-extrabold text-slate-900">Accommodation, Food &amp; Connectivity</h2>
        {data?.stayType && (
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-600">
            {data.stayType}
          </span>
        )}
      </div>

      {!data ? <div className="mb-3"><SectionEmpty /></div> : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {data?.items.map((item) => {
          const Icon = (item.icon && ICONS[item.icon]) || Info;
          return (
            <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <div className="mb-1.5 flex items-center gap-2">
                <Icon className="h-4 w-4 text-sky-600" aria-hidden />
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                  {item.label}
                </h3>
              </div>
              <p className="text-xs leading-5 text-slate-600">{item.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
