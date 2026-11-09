import { NextResponse } from "next/server";
import { auth } from "@/auth"; // Adjust this import if your auth file is elsewhere
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized. Please log in to save." }, { status: 401 });
    }

    const { title, itinerary } = await req.json();

    if (!itinerary || itinerary.length === 0) {
      return NextResponse.json({ error: "No itinerary data provided" }, { status: 400 });
    }

    const savedPlan = await prisma.savedPlan.create({
      data: {
        userId: session.user.id,
        title: title || "My Nepal Trip",
        itinerary: itinerary, // Prisma handles JSON natively
      },
    });

    return NextResponse.json({ success: true, plan: savedPlan });

  } catch (error) {
    console.error("Save Plan Error:", error);
    return NextResponse.json({ error: "Failed to save plan" }, { status: 500 });
  }
}
