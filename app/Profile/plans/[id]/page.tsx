import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import SavedPlanView from "@/app/components/plans/SavedPlanView";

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

  const itinerary = plan.itinerary as any[];

  return (
    <div className="bg-slate-50 min-h-screen pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/Profile/plans" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-900 mb-4 transition">
            <ChevronLeft className="w-4 h-4" /> Back to My Trips
          </Link>
          <h1 className="text-3xl font-black text-slate-900">{plan.title}</h1>
          <p className="text-slate-500 mt-1">Saved on {new Date(plan.createdAt).toLocaleDateString()}</p>
        </div>

        <SavedPlanView itinerary={itinerary} />
      </div>
    </div>
  );
}