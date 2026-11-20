import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import SavedPlanView from "@/app/components/plans/SavedPlanView";
import { resolvePlanCover } from "@/lib/planCoverServer";

export default async function SavedPlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const plan = await prisma.savedPlan.findUnique({
    where: { id: id },
  });

  if (!plan || plan.userId !== session.user.id) {
    notFound();
  }

  const rawItinerary = plan.itinerary as any[];
  const coverImage = resolvePlanCover(plan.coverImage, {
    title: plan.title,
    destination: plan.destination,
    days: rawItinerary ?? [],
  });

  // Older plans have no per-day location: fall back to the plan's destination
  const itinerary = Array.isArray(rawItinerary)
    ? rawItinerary.map((d: any) => ({
        ...d,
        location: (typeof d?.location === "string" && d.location) || plan.destination || "",
      }))
    : [];

  return (
    <div className="bg-slate-50 min-h-screen">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 lg:px-10 pt-2 pb-6">
        <Link
          href="/Profile/plans"
          className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900 mb-2 transition"
        >
          <ChevronLeft className="w-3.5 h-3.5" /> Back to My Trips
        </Link>

        <SavedPlanView
          itinerary={itinerary}
          title={plan.title}
          planId={plan.id}
          coverImage={coverImage}
          savedOn={new Date(plan.createdAt).toLocaleDateString()}
        />
      </div>
    </div>
  );
}