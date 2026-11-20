import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import ItineraryEditorClient, { type InitialPlan } from "@/app/Profile/plans/[id]/edit/ItineraryEditorClient";
import { normalizeItinerary } from "@/lib/itinerary";
import { addDays } from "@/app/data/ebc-itinerary";
import { coverForPlan } from "@/lib/planCover";
import { getSamplePlan } from "@/app/data/sample-plans";

function toISODate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Unsaved starting point for a new plan.
 * `?trek=<poiId>` opens a copy of a trek's demo, `?sample=<slug>` opens one of
 * the ready-made trips. Either way nothing is written until the user edits
 * (draft) or presses Save.
 */
export default async function NewPlanEditPage({
  searchParams,
}: {
  searchParams: Promise<{ trek?: string; sample?: string }>;
}) {
  const { trek, sample } = await searchParams;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const today = toISODate(new Date());

  // ── Ready-made sample trip ──
  const samplePlan = getSamplePlan(sample);
  if (samplePlan) {
    const days = normalizeItinerary(
      samplePlan.days.map((d, i) => ({ ...d, dateISO: addDays(today, i) })),
      { startDateISO: today }
    );
    if (days.length === 0) notFound();

    const initialPlan: InitialPlan = {
      id: "new",
      title: samplePlan.title,
      destination: days[0]?.location ?? "Nepal",
      description: samplePlan.summary,
      coverImage: samplePlan.coverImage,
      startDateISO: days[0].dateISO,
      endDateISO: days[days.length - 1].dateISO,
      days,
      status: "draft",
      draftScope: `sample-${samplePlan.slug}`,
    };

    return <ItineraryEditorClient initialPlan={initialPlan} />;
  }

  // ── Copy of a trek's demo ──
  const poiId = Number(trek);
  if (!Number.isFinite(poiId)) notFound();

  const row = await prisma.trekDetail.findUnique({
    where: { poiId },
    include: { poi: { include: { geo: true } } },
  });
  if (!row) notFound();

  const days = normalizeItinerary(row.itinerary ?? [], {
    startDateISO: today,
    defaultLocation: row.poi.geo?.name ?? row.poi.name,
  }).map((d, i) => ({ ...d, day: i + 1, dateISO: addDays(today, i) }));

  if (days.length === 0) notFound();

  const initialPlan: InitialPlan = {
    id: "new",
    title: row.poi.name,
    destination: row.poi.geo?.name ?? row.poi.name,
    description: "",
    coverImage:
      row.coverImage ??
      coverForPlan({ title: row.poi.name, destination: row.poi.geo?.name ?? row.poi.name }),
    startDateISO: days[0].dateISO,
    endDateISO: days[days.length - 1].dateISO,
    days,
    sourceTrekPoiId: poiId,
    status: "draft",
    draftScope: `trek-${poiId}`,
  };

  return <ItineraryEditorClient initialPlan={initialPlan} />;
}
