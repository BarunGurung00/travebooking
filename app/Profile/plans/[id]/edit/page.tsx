import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import ItineraryEditorClient, { type InitialPlan } from "./ItineraryEditorClient";
import { normalizeItinerary } from "@/lib/itinerary";
import { resolvePlanCover } from "@/lib/planCoverServer";

function toISODate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default async function EditPlanPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const plan = await prisma.savedPlan.findUnique({ where: { id } });

  if (!plan || plan.userId !== session.user.id) {
    notFound();
  }

  // Loaded on the server: no client fetch on refresh, and every legacy row goes
  // through the same normalizer as newly generated plans.
  const startDateISO = plan.startDate ? toISODate(plan.startDate) : undefined;
  const anchor = startDateISO ?? toISODate(new Date());
  const days = normalizeItinerary(plan.itinerary, {
    startDateISO: anchor,
    defaultLocation: plan.destination ?? undefined,
  });

  const firstDayISO = days[0]?.dateISO ?? anchor;
  const lastDayISO = days[days.length - 1]?.dateISO ?? firstDayISO;

  // Legacy rows have no cover: derive one so the page is never blank, and the
  // next save persists it.
  const coverImage = resolvePlanCover(plan.coverImage, {
    title: plan.title,
    destination: plan.destination,
    days,
  });

  const initialPlan: InitialPlan = {
    id: plan.id,
    title: plan.title,
    destination: plan.destination ?? "",
    description: plan.description ?? "",
    coverImage,
    startDateISO: firstDayISO,
    endDateISO: lastDayISO,
    days,
  };

  return <ItineraryEditorClient initialPlan={initialPlan} />;
}
