"use client";

import { useState } from "react";
import { Sun, CloudRain, Snowflake, Leaf, Star, TrendingDown, TrendingUp, AlertTriangle } from "lucide-react";

type SeasonData = {
  id: string;
  name: string;
  months: string;
  icon: React.ReactNode;
  rating: "Best" | "Good" | "Caution" | "Bad";
  pricing: { label: string; percentage: string; isCheaper: boolean };
  warningText: string;
  weather: string;
  crowds: string;
  pros: string;
  cons: string;
};

const SEASONS: SeasonData[] = [
  {
    id: "spring",
    name: "Spring",
    months: "Mar - May",
    icon: <Leaf className="w-5 h-5 text-green-600" />,
    rating: "Best",
    pricing: { label: "Peak Season", percentage: "Standard Price", isCheaper: false },
    warningText: "Best Overall",
    weather: "Clear skies (70-80%), temps -5°C to 15°C.",
    crowds: "Busy (200-300 trekkers/day).",
    pros: "Rhododendrons blooming, stable weather, all teahouses open.",
    cons: "Higher prices, crowded trails, flights use Manthali airport.",
  },
  {
    id: "autumn",
    name: "Autumn",
    months: "Sep - Nov",
    icon: <Sun className="w-5 h-5 text-amber-600" />,
    rating: "Best",
    pricing: { label: "Peak Season", percentage: "Standard Price", isCheaper: false },
    warningText: "Best Overall",
    weather: "Crystal clear (80-90%), -10°C to 12°C.",
    crowds: "Busy but manageable, especially in October.",
    pros: "Best mountain views of the year, stable weather.",
    cons: "Colder than spring, flights use Manthali airport, Dashain festival crowds.",
  },
  {
    id: "winter",
    name: "Winter",
    months: "Dec - Feb",
    icon: <Snowflake className="w-5 h-5 text-sky-600" />,
    rating: "Caution",
    pricing: { label: "Off-Peak", percentage: "-30% vs Peak", isCheaper: true },
    warningText: "Experienced Trekkers",
    weather: "Extreme cold (-25°C at Gorakshep), snow blocks high trails.",
    crowds: "Very quiet, almost empty trails.",
    pros: "Cheapest prices, no crowds.",
    cons: "Most teahouses closed, frostbite risk, dangerous above 4,500m.",
  },
  {
    id: "monsoon",
    name: "Monsoon",
    months: "Jun - Aug",
    icon: <CloudRain className="w-5 h-5 text-slate-600" />,
    rating: "Bad",
    pricing: { label: "Off-Peak", percentage: "-50% vs Peak", isCheaper: true },
    warningText: "Not Recommended",
    weather: "Heavy daily rain, leeches, clouds hide mountains.",
    crowds: "Very quiet.",
    pros: "Cheapest prices, lush green forests.",
    cons: "Landslide risk, flight delays, terrible views.",
  },
];

export default function SeasonSelector() {
  const [activeSeason, setActiveSeason] = useState<string>("spring");

  const getRatingBadge = (rating: string, warningText: string) => {
    if (rating === "Best") return { color: "bg-green-100 text-green-800 border-green-200", icon: <Star className="w-3.5 h-3.5 fill-green-700" /> };
    if (rating === "Good") return { color: "bg-sky-100 text-sky-800 border-sky-200", icon: null };
    if (rating === "Caution") return { color: "bg-amber-100 text-amber-800 border-amber-200", icon: <AlertTriangle className="w-3.5 h-3.5" /> };
    return { color: "bg-red-100 text-red-800 border-red-200", icon: <AlertTriangle className="w-3.5 h-3.5" /> };
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6">
      <h2 className="text-xl font-extrabold text-slate-900 mb-4">Best Time to Trek</h2>
      
      {/* Season Buttons Row (Equal Size, No Months) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {SEASONS.map((season) => (
          <button
            key={season.id}
            onClick={() => setActiveSeason(season.id)}
            className={`flex flex-col items-center justify-center gap-1 px-4 py-3 rounded-xl text-sm font-bold border transition-all ${
              activeSeason === season.id
                ? "bg-slate-900 text-white border-slate-900 shadow-md transform scale-[1.02]"
                : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            {season.icon}
            <span>{season.name}</span>
          </button>
        ))}
      </div>

      {/* Expanded Box */}
      {SEASONS.map((season) => {
        if (activeSeason !== season.id) return null;
        const badge = getRatingBadge(season.rating, season.warningText);
        
        return (
          <div key={season.id} className="bg-slate-50 rounded-2xl border border-slate-200 p-5 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex flex-wrap items-center gap-3 mb-4 pb-4 border-b border-slate-200">
              <h3 className="text-lg font-extrabold text-slate-900">{season.name} Season <span className="text-slate-400 font-medium text-sm ml-1">({season.months})</span></h3>
              
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-extrabold border ${badge.color}`}>
                {badge.icon} {season.warningText}
              </span>

              <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border ${
                season.pricing.isCheaper 
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                  : "bg-slate-100 text-slate-700 border-slate-300"
              }`}>
                {season.pricing.isCheaper ? <TrendingDown className="w-3.5 h-3.5" /> : <TrendingUp className="w-3.5 h-3.5" />}
                {season.pricing.percentage}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Weather</div>
                <p className="text-sm text-slate-700">{season.weather}</p>
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-1">Crowds</div>
                <p className="text-sm text-slate-700">{season.crowds}</p>
              </div>
              <div>
                <div className="text-xs font-bold text-green-600 uppercase tracking-wide mb-1">Pros</div>
                <p className="text-sm text-slate-700">{season.pros}</p>
              </div>
              <div>
                <div className="text-xs font-bold text-red-600 uppercase tracking-wide mb-1">Cons</div>
                <p className="text-sm text-slate-700">{season.cons}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
