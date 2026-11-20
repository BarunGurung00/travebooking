import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { resolveCover, coverForPlan, isAllowedCover } from "@/lib/planCover";
import { normalizeItinerary, serializeItinerary } from "@/lib/itinerary";

/** Recent plans for the AI planner page (own plans only). */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ plans: [] });
  }

  const rows = await prisma.savedPlan.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 12,
    select: {
      id: true,
      title: true,
      coverImage: true,
      destination: true,
      createdAt: true,
      itinerary: true,
    },
  });

  const plans = rows.map((p) => {
    const days = Array.isArray(p.itinerary) ? (p.itinerary as any[]) : [];
    return {
      id: p.id,
      title: p.title,
      coverImage: resolveCover(p.coverImage, {
        title: p.title,
        destination: p.destination,
        dayText: days.map((d) => `${d?.title ?? ""} ${d?.location ?? ""}`).join(" "),
      }),
      destination: p.destination,
      createdAt: p.createdAt.toISOString(),
      days: days.length,
    };
  });

  return NextResponse.json({ plans });
}

/**
 * Create a plan from any itinerary: an AI chat, a trek demo or a sample trip.
 * When `trekPoiId` is present we reuse an existing copy instead of duplicating.
 */
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const trekPoiId = Number(body?.trekPoiId);
    const hasTrek = Number.isFinite(trekPoiId) && trekPoiId > 0;
    const forceNew = body?.forceNew === true;

    if (hasTrek && !forceNew) {
      const existing = await prisma.savedPlan.findFirst({
        where: { userId: session.user.id, sourceTrekPoiId: trekPoiId },
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true },
      });
      if (existing) return NextResponse.json({ success: true, reused: true, plan: existing });
    }

    const title =
      typeof body?.title === "string" && body.title.trim() ? body.title.trim() : "My Nepal Trip";
    const destination =
      typeof body?.destination === "string" && body.destination.trim() ? body.destination.trim() : undefined;

    const days = normalizeItinerary(body?.itinerary, { defaultLocation: destination });
    if (days.length === 0) {
      return NextResponse.json({ error: "No itinerary data provided" }, { status: 400 });
    }

    const payload = serializeItinerary(days);
    const json = JSON.parse(JSON.stringify(payload));
    const startDateISO = payload[0]?.dateISO;

    const created = await prisma.savedPlan.create({
      data: {
        userId: session.user.id,
        title,
        sourceTrekPoiId: hasTrek ? trekPoiId : null,
        status: body?.status === "draft" ? "draft" : "saved",
        destination: destination ?? null,
        startDate: startDateISO ? new Date(`${startDateISO}T00:00:00`) : null,
        coverImage: isAllowedCover(body?.coverImage)
          ? body.coverImage
          : coverForPlan({
              title,
              destination: destination ?? null,
              dayText: payload.map((d) => `${d.title} ${d.location}`).join(" "),
            }),
        itinerary: json,
      },
      select: { id: true, title: true },
    });

    return NextResponse.json({ success: true, reused: false, plan: created });
  } catch (error) {
    console.error("Create Plan Error:", error);
    return NextResponse.json({ error: "Failed to create plan" }, { status: 500 });
  }
}
