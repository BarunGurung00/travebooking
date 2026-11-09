"use client";

import { Send, Calendar, Users, Clock } from "lucide-react";
import { useRouter } from "next/navigation";


export default function PlanWithAIPage() {
  const router = useRouter();

  return (
    <div className="min-h-[calc(100vh-64px)] bg-white flex flex-col items-center pt-12 pb-8 px-4 sm:px-6 lg:px-8">

      {/* Header Section */}
      <div className="max-w-3xl w-full text-center space-y-3 mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-slate-700 tracking-tight leading-tight">
          Plan your trip with MyHimalayanTrip's AI <br className="hidden sm:block" />
          travel assistant
        </h1>
        <p className="text-slate-700 text-sm sm:text-base max-w-2xl mx-auto">
          Find the best-fit treks, permits, and itineraries from our curated Nepal database.
        </p>
      </div>

      {/* Search Input Box */}
      <div className="max-w-[680px] w-full relative mb-4">
        <form
          
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.currentTarget);
            const query = formData.get("query");
            if (query) {
              const chatId = crypto.randomUUID();
              localStorage.setItem(`mht_prompt_${chatId}`, query as string);
              // Redirect with ?view=chat
              router.push(`/PlanWithAI/chat/${chatId}?view=chat`);
            }
          }}
          className="relative flex items-center w-full bg-white rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.06)] border border-slate-300 p-2 focus-within:ring-2 focus-within:ring-slate-800 focus-within:border-transparent transition-all"
        >
          <input
            name="query"
            autoComplete="off"
            placeholder="e.g., Plan a 14-day Everest Base Camp trek"
            className="w-full bg-transparent border-none outline-none pl-4 pr-14 py-3 text-slate-700 placeholder:text-slate-500 text-base h-[56px]"
            required
          />
          <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-slate-900 hover:bg-sky-600 text-white rounded-full flex items-center justify-center transition-colors">
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </form>

        <div className="mt-3  text-left pl-4">
          <p className="text-xs text-slate-500">Tip: use "@" to mention a place</p>
        </div>
      </div>

      {/* Quick Action Pills */}
      <div className="flex items-center gap-2 mb-10">
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
          <Calendar className="w-3.5 h-3.5" /> Dates
        </button>
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
          <Users className="w-3.5 h-3.5" /> Travelers
        </button>
        <button className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition">
          <Clock className="w-3.5 h-3.5" /> Recents
        </button>
      </div>

      {/* Try Asking Section */}
      <div className="max-w-[1000px] w-full flex-1">
        <h2 className="text-xl font-bold text-slate-900 mb-4">Try asking</h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 h-[300px]">

          {/* Card 1 */}
          <div className="group relative rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition h-full">
            <img
              src="https://images.unsplash.com/photo-1544735716-392fe2489ffa?q=80&w=600&auto=format&fit=crop"
              alt="Everest"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/10 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-white font-semibold text-sm leading-snug drop-shadow-md">
                Plan a 14-day Everest Base Camp trek
              </p>
            </div>
          </div>

          {/* Card 2 */}
          <div className="group relative rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition h-full">
            <img
              src="https://images.unsplash.com/photo-1570168007204-dfb528c6958f?q=80&w=600&auto=format&fit=crop"
              alt="Annapurna"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/10 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-white font-semibold text-sm leading-snug drop-shadow-md">
                Create a budget Annapurna Circuit itinerary
              </p>
            </div>
          </div>

          {/* Card 3 */}
          <div className="group relative rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition h-full">
            <img
              src="https://images.unsplash.com/photo-1528164344705-47542687000d?q=80&w=600&auto=format&fit=crop"
              alt="Kathmandu"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/10 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-white font-semibold text-sm leading-snug drop-shadow-md">
                What permits do I need for a 2-week trek?
              </p>
            </div>
          </div>

          {/* Card 4 */}
          <div className="group relative rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition h-full">
            <img
              src="https://images.unsplash.com/photo-1582233475402-9c9126782398?q=80&w=600&auto=format&fit=crop"
              alt="Luxury"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/10 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-white font-semibold text-sm leading-snug drop-shadow-md">
                Suggest a luxury lodge trek for a family
              </p>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
