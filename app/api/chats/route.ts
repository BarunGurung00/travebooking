import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/** Chats drawer: called only when the drawer opens. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ chats: [] });

  const chats = await prisma.chat.findMany({
    where: { userId: session.user.id },
    orderBy: { updatedAt: "desc" },
    take: 30,
    select: { id: true, title: true, planId: true, updatedAt: true },
  });

  return NextResponse.json({ chats });
}

/** Create (or update) a chat. Used by the AI route so a turn costs one call. */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const title = typeof body?.title === "string" && body.title.trim() ? body.title.trim().slice(0, 120) : "New chat";
  const messages = Array.isArray(body?.messages) ? body.messages : [];
  const id = typeof body?.id === "string" && body.id ? body.id : undefined;

  if (id) {
    const existing = await prisma.chat.findUnique({ where: { id }, select: { userId: true } });
    if (!existing || existing.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const updated = await prisma.chat.update({
      where: { id },
      data: { messages, title },
      select: { id: true },
    });
    return NextResponse.json({ chat: updated });
  }

  const created = await prisma.chat.create({
    data: { userId: session.user.id, title, messages },
    select: { id: true },
  });
  return NextResponse.json({ chat: created });
}
