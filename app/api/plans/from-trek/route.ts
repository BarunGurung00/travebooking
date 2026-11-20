import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { normalizeItinerary, serializeItinerary } from "@/lib/itinerary";
import { coverForPlan, isAllowedCover } from "@/lib/planCover";

/**
 * Clone a trek's demo itinerary into a plan for the current user.
 *
 * Find-or-create: if this user already cloned this trek, we return that plan
 * instead of making another identical copy. Pass `forceNew: true` to clone
 * again deliberately.
 */
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized. Please log in." }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const trekPoiId = Number(body?.trekPoiId);
    if (!Number.isFinite(trekPoiId)) {
      return NextResponse.json({ error: "trekPoiId is required" }, { status: 400 });
    }

    const forceNew = body?.forceNew === true;
    const status = body?.status === "draft" ? "draft" : "saved";

    if (!forceNew) {
      const existing = await prisma.savedPlan.findFirst({
        where: { userId: session.user.id, sourceTrekPoiId: trekPoiId },
        orderBy: { createdAt: "desc" },
        select: { id: true, title: true, status: true },
      });

      if (existing) {
        return NextResponse.json({ success: true, reused: true, plan: existing });
      }
    }

    const title = typeof body?.title === "string" && body.title.trim() ? body.title.trim() : "My Nepal Trip";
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
        sourceTrekPoiId: trekPoiId,
        status,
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
    console.error("Clone Trek Plan Error:", error);
    return NextResponse.json({ error: "Failed to create plan" }, { status: 500 });
  }
}
