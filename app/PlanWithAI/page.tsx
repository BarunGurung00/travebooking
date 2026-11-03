import PoiCatalog from "@/app/components/PoiCatalog";
import { Sparkles } from "lucide-react";

export const metadata = {
  title: "Plan with AI | MyHimalayanTrip",
  description: "AI-powered trip planning for Nepal — itineraries, permits, and transport.",
};

export default function PlanWithAIPage() {
  return (
    <div className="max-w-2xl mx-auto py-16 px-4 text-center">
      <div className="w-20 h-20 mx-auto rounded-full bg-sky-100 flex items-center justify-center mb-6">
        <Sparkles className="w-10 h-10 text-sky-600" />
      </div>
      <h1 className="text-2xl font-black text-slate-900">Plan with AI</h1>
      <p className="text-sm text-slate-500 mt-3">
        AI-powered trip planning is coming soon. Describe your trip and get
        a custom itinerary, permits, and transport recommendations.
      </p>
      <p className="inline-block mt-6 text-xs font-extrabold text-sky-600 bg-sky-50 px-3 py-1 rounded-full">
        Coming soon
      </p>
    </div>
  );
}
