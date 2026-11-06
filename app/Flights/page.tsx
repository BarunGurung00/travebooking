import { Plane } from "lucide-react";
import FlightWidget from "@/app/components/FlightWidget";

export default function FlightsPage() {
  return (
    <div className="flex flex-col bg-slate-50 min-h-screen">
      {/* Hero Section */}
      <section className="bg-slate-900 text-white relative py-24 pb-32">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-40"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1436491865332-7a61a109cc05?q=80&w=2070&auto=format&fit=crop')`,
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold bg-sky-500/20 text-sky-400 border border-sky-500/30 mb-3">
            <Plane className="w-3 h-3" /> Flights
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Fly to the <span className="text-sky-400">Himalayas</span>
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
            Compare and book the best flight deals to Kathmandu (KTM) and beyond.
          </p>
        </div>
      </section>

      {/* Search & Results Section (Pulled up into the hero) */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 w-full pb-24">
        <FlightWidget />
      </section>
    </div>
  );
}
