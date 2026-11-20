import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { normalizeItinerary, serializeItinerary } from "@/lib/itinerary";
import { isAllowedCover } from "@/lib/planCover";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized. Please log in to save." }, { status: 401 });
    }

    const existing = await prisma.savedPlan.findUnique({ where: { id } });

    if (!existing || existing.userId !== session.user.id) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    const body = await req.json();
    const startDateISO =
      typeof body?.startDateISO === "string" && body.startDateISO ? body.startDateISO : undefined;

    // Never trust the client's shape: re-normalize before persisting.
    const destination =
      typeof body?.destination === "string" && body.destination.trim()
        ? body.destination.trim()
        : (existing.destination ?? undefined);

    const days = normalizeItinerary(body?.itinerary, { startDateISO, defaultLocation: destination });

    if (days.length === 0) {
      return NextResponse.json({ error: "An itinerary needs at least one day" }, { status: 400 });
    }

    const payload = serializeItinerary(days);
    // Strip undefined keys so the JSON column gets a clean document
    const json = JSON.parse(JSON.stringify(payload));

    const updated = await prisma.savedPlan.update({
      where: { id },
      data: {
        title:
          typeof body?.title === "string" && body.title.trim() ? body.title.trim() : existing.title,
        destination: destination ?? existing.destination,
        description:
          typeof body?.description === "string" ? body.description : existing.description,
        startDate: startDateISO ? new Date(`${startDateISO}T00:00:00`) : existing.startDate,
        // Only bundled images or https URLs — never arbitrary strings
        coverImage: isAllowedCover(body?.coverImage) ? body.coverImage : existing.coverImage,
        status: body?.status === "draft" ? "draft" : "saved",
        itinerary: json,
      },
      select: { id: true, title: true, updatedAt: true },
    });

    return NextResponse.json({
      success: true,
      plan: { id: updated.id, title: updated.title, updatedAt: updated.updatedAt, days: payload.length },
    });
  } catch (error) {
    console.error("Update Plan Error:", error);
    return NextResponse.json({ error: "Failed to save plan" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const plan = await prisma.savedPlan.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });

    if (!plan || plan.userId !== session.user.id) {
      return NextResponse.json({ error: "Plan not found" }, { status: 404 });
    }

    await prisma.savedPlan.delete({ where: { id } });

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("Delete Plan Error:", error);
    return NextResponse.json({ error: "Failed to delete plan" }, { status: 500 });
  }
}
