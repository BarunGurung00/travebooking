import { NextResponse } from "next/server";
import { auth } from "@/auth"; // Adjust this import if your auth file is elsewhere
import { prisma } from "@/lib/prisma";
import { normalizeItinerary, serializeItinerary } from "@/lib/itinerary";
import { coverForPlan, isAllowedCover, DEFAULT_COVER } from "@/lib/planCover";
import { wikipediaImageFor } from "@/lib/wikiImage";
import { mapboxThumb } from "@/lib/stopImage";

export async function POST(req: Request) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized. Please log in to save." }, { status: 401 });
    }

    const { title, itinerary, destination, coverImage, sourceChatId } = await req.json();

    // Funnel into the canonical shape: AI-generated plans are then stored
    // exactly like hand-edited ones.
    // Destination: the AI's answer, else the most common day location, else none
    const providedDestination = typeof destination === "string" ? destination.trim() : "";
    const locationCounts = new Map<string, number>();
    if (Array.isArray(itinerary)) {
      for (const d of itinerary) {
        const loc = typeof (d as any)?.location === "string" ? (d as any).location.trim() : "";
        if (loc) locationCounts.set(loc, (locationCounts.get(loc) ?? 0) + 1);
      }
    }
    const mostCommonLocation = [...locationCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "";
    const derivedDestination = providedDestination || mostCommonLocation;

    const days = normalizeItinerary(itinerary, { defaultLocation: derivedDestination || undefined });

    if (days.length === 0) {
      return NextResponse.json({ error: "No itinerary data provided" }, { status: 400 });
    }

    const payload = serializeItinerary(days);
    const json = JSON.parse(JSON.stringify(payload));
    const startDateISO = payload[0]?.dateISO;

    // Re-saving the same chat updates its plan instead of duplicating it
    if (typeof sourceChatId === "string" && sourceChatId) {
      const existing = await prisma.savedPlan.findFirst({
        where: { userId: session.user.id, sourceChatId },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });

      if (existing) {
        const updated = await prisma.savedPlan.update({
          where: { id: existing.id },
          data: {
            title: title || "My Nepal Trip",
            destination: derivedDestination || null,
            startDate: startDateISO ? new Date(`${startDateISO}T00:00:00`) : null,
            status: "saved",
            itinerary: json,
          },
        });
        return NextResponse.json({ success: true, plan: updated, updated: true });
      }
    }

    // Cover chain: coordinates -> bundled destination -> region -> Wikipedia.
    let resolvedCover = isAllowedCover(coverImage)
      ? coverImage
      : coverForPlan({
          title: typeof title === "string" ? title : null,
          destination: derivedDestination || null,
          lat: payload[0]?.lat,
          lng: payload[0]?.lng,
          dayText: payload.map((d) => `${d.title} ${d.location}`).join(" "),
        });

    // Prefer a photo that belongs to this plan (a stop photo), then the region,
    // then a live map thumbnail of where the trip starts.
    if (!isAllowedCover(coverImage)) {
      const stopPhoto = payload
        .flatMap((d: any) => d.blocks ?? [])
        .map((b: any) => b?.image)
        .find((v: any) => typeof v === "string" && /^https?:\/\//.test(v));
      if (stopPhoto) resolvedCover = stopPhoto;
    }

    if (resolvedCover === DEFAULT_COVER) {
      const first = payload[0];
      const thumb = mapboxThumb(first?.lat, first?.lng, 640, 480);
      if (thumb) resolvedCover = thumb;
    }

    if (resolvedCover === DEFAULT_COVER && derivedDestination) {
      const wiki = await wikipediaImageFor(derivedDestination);
      if (wiki) resolvedCover = wiki;
    }

    const savedPlan = await prisma.savedPlan.create({
      data: {
        userId: session.user.id,
        title: title || "My Nepal Trip",
        sourceChatId: typeof sourceChatId === "string" && sourceChatId ? sourceChatId : null,
        destination: derivedDestination || null,
        startDate: startDateISO ? new Date(`${startDateISO}T00:00:00`) : null,
        // A cover is picked once, at creation, so the trip looks the same everywhere.
        coverImage: resolvedCover,
        itinerary: json,
      },
    });

    return NextResponse.json({ success: true, plan: savedPlan });

  } catch (error) {
    console.error("Save Plan Error:", error);
    return NextResponse.json({ error: "Failed to save plan" }, { status: 500 });
  }
}
