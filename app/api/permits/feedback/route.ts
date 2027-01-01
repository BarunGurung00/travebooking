import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const FEEDBACK_TYPES = new Set([
  "wrong_price",
  "rule_changed",
  "office_hours",
  "broken_link",
]);

/** POST /api/permits/feedback — lightweight community correction. */
export async function POST(req: Request) {
  const session = await auth();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const record =
    typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const permitSlug = typeof record.permitSlug === "string" ? record.permitSlug.trim() : "";
  const type = typeof record.type === "string" ? record.type : "";
  const note = typeof record.note === "string" ? record.note.trim() : "";

  if (!permitSlug || !FEEDBACK_TYPES.has(type) || note.length < 3 || note.length > 2000) {
    return NextResponse.json({ error: "Please choose a category and add a short note." }, { status: 400 });
  }

  const permit = await prisma.permit.findFirst({
    where: { slug: permitSlug, type: "permit" },
    select: { id: true },
  });
  if (!permit) {
    return NextResponse.json({ error: "Permit not found" }, { status: 404 });
  }

  await prisma.permitFeedback.create({
    data: {
      permitId: permit.id,
      userId: session?.user?.id ?? null,
      type,
      note,
    },
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
