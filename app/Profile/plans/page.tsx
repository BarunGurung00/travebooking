import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Compass } from "lucide-react";
import PlanCard from "@/app/components/plans/PlanCard";
import { resolvePlanCover } from "@/lib/planCoverServer";

export default async function MyPlansPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const rows = await prisma.savedPlan.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  const plans = rows.map((plan) => {
    const days = Array.isArray(plan.itinerary) ? (plan.itinerary as any[]) : [];
    return {
      id: plan.id,
      title: plan.title,
      status: plan.status,
      createdAt: plan.createdAt.toISOString(),
      days: days.length,
      coverImage: resolvePlanCover(plan.coverImage, {
        title: plan.title,
        destination: plan.destination,
        days,
      }),
    };
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-900">My Saved Plans</h1>
          <p className="text-slate-500 mt-1">Your custom AI-generated itineraries.</p>
        </div>
        <Link
          href="/PlanWithAI"
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-sm font-bold rounded-xl hover:bg-slate-800 transition"
        >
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
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} />
          ))}
        </div>
      )}
    </div>
  );
}
