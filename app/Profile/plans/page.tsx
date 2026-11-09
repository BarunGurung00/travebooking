import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MapPin, Calendar, Compass, ArrowRight } from "lucide-react";

export default async function MyPlansPage() {
  const session = await auth();
  
  if (!session?.user?.id) {
    redirect("/login");
  }

  const plans = await prisma.savedPlan.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900">My Saved Plans</h1>
          <p className="text-slate-500 mt-1">Your custom AI-generated itineraries.</p>
        </div>
        <Link href="/PlanWithAI" className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition">
          <Compass className="w-4 h-4" /> Plan a New Trip
        </Link>
      </div>

      {plans.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-slate-200">
          <Compass className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900">No saved plans yet</h2>
          <p className="text-slate-500 mt-2 mb-6">Start a chat with our AI to generate your first itinerary.</p>
          <Link href="/PlanWithAI" className="px-6 py-2.5 bg-sky-600 text-white font-bold rounded-xl hover:bg-sky-700 transition">
            Start Planning
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const days = (plan.itinerary as any[])?.length || 0;
            return (
              <Link key={plan.id} href={`/Profile/plans/${plan.id}`} className="group bg-white rounded-3xl border border-slate-200 overflow-hidden hover:shadow-lg transition">
                <div className="h-40 bg-slate-100 relative overflow-hidden">
                  <img src={`https://source.unsplash.com/random/600x400/?nepal,mountain&sig=${plan.id}`} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                </div>
                <div className="p-5">
                  <h3 className="font-extrabold text-slate-900 text-lg line-clamp-1">{plan.title}</h3>
                  <div className="mt-3 flex items-center gap-4 text-xs font-semibold text-slate-500">
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {days} Days</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Nepal</span>
                  </div>
                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-sky-600 font-bold text-sm">
                    View Itinerary <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
