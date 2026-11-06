import { Building2, Tent, Home } from "lucide-react";
import FlightWidget from "@/app/components/FlightWidget";

export default function StaysPage() {
  return (
    <div className="flex flex-col bg-slate-50 min-h-screen">
      {/* Hero Section */}
      <section className="bg-slate-900 text-white relative py-20">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-40"
          style={{
            backgroundImage: `url('https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?q=80&w=2070&auto=format&fit=crop')`,
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold bg-sky-500/20 text-sky-400 border border-sky-500/30 mb-3">
            Accommodation
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight">
            Find Your Perfect <span className="text-sky-400">Stay</span>
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
            From luxury 5-star hotels in Kathmandu to cozy teahouses in the Himalayas. Book securely with our partners.
          </p>
        </div>
      </section>

      {/* Flight Widget Section */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 -mt-6 relative z-10">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-extrabold text-slate-900">Getting to Nepal?</h2>
          <p className="text-sm text-slate-500 mt-1">Compare flight prices to Kathmandu (KTM) with our partner.</p>
        </div>
        <FlightWidget />
      </section>

      {/* Nepali Accommodation Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-extrabold text-slate-900">Unique Stays in Nepal</h2>
          <p className="text-sm text-slate-500 mt-1">We are currently curating the best local teahouses, homestays, and boutique lodges.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-3xl p-6 border border-slate-200 text-center hover:shadow-lg transition">
            <div className="w-14 h-14 bg-sky-50 text-sky-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-7 h-7" />
            </div>
            <h3 className="font-extrabold text-slate-900 mb-2">Luxury Lodges</h3>
            <p className="text-xs text-slate-500">5-star comfort in Kathmandu, Pokhara, and Chitwan.</p>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 text-center hover:shadow-lg transition">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Home className="w-7 h-7" />
            </div>
            <h3 className="font-extrabold text-slate-900 mb-2">Homestays</h3>
            <p className="text-xs text-slate-500">Live with local families in traditional villages.</p>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-200 text-center hover:shadow-lg transition">
            <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Tent className="w-7 h-7" />
            </div>
            <h3 className="font-extrabold text-slate-900 mb-2">Teahouses</h3>
            <p className="text-xs text-slate-500">Cozy mountain stays along the Everest and Annapurna trails.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
