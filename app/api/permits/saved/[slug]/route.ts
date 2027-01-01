import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/** DELETE /api/permits/saved/[slug] — remove one bookmarked permit by slug. */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  const { slug } = await params;
  if (!slug || slug.length > 160) {
    return NextResponse.json({ error: "Invalid permit slug" }, { status: 400 });
  }

  const deleted = await prisma.savedPermit.deleteMany({
    where: {
      userId: session.user.id,
      permit: { slug },
    },
  });

  return NextResponse.json({ removed: deleted.count });
}
