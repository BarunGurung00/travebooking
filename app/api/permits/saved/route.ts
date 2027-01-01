import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

/** Shape of one saved permit sent to the client (bookmarks are keyed by slug). */
export type SavedPermitItem = {
  id: number;
  slug: string;
  name: string;
  categorySlug: string;
  subcategorySlug: string;
  href: string;
  savedAt: string;
};

type SavedPermitRow = {
  createdAt: Date;
  permit: {
    id: number;
    name: string;
    slug: string;
    parent: {
      slug: string;
      parent: { slug: string } | null;
    } | null;
  };
};

function toItem(row: SavedPermitRow): SavedPermitItem {
  const categorySlug = row.permit.parent?.parent?.slug ?? "";
  const subcategorySlug = row.permit.parent?.slug ?? "";
  return {
    id: row.permit.id,
    slug: row.permit.slug,
    name: row.permit.name,
    categorySlug,
    subcategorySlug,
    href:
      categorySlug && subcategorySlug
        ? `/Nepal-Permits/${categorySlug}/${subcategorySlug}/${row.permit.slug}`
        : "/Nepal-Permits",
    savedAt: row.createdAt.toISOString(),
  };
}

async function listSaved(userId: string): Promise<SavedPermitItem[]> {
  const rows = await prisma.savedPermit.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      permit: {
        select: {
          id: true,
          name: true,
          slug: true,
          parent: {
            select: {
              slug: true,
              parent: { select: { slug: true } },
            },
          },
        },
      },
    },
  });
  return rows.map(toItem);
}

/** GET /api/permits/saved — the signed-in user's saved permits (anonymous → empty). */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ items: [] });
  }

  return NextResponse.json({ items: await listSaved(session.user.id) });
}

/**
 * POST /api/permits/saved — bookmark one or many permits.
 * Body: `{ slug: string }` or `{ slugs: string[] }` (the anonymous local cache).
 * Idempotent; returns the full saved list so the client can reconcile.
 */
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }
  const userId = session.user.id;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const record = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const raw = Array.isArray(record.slugs)
    ? record.slugs
    : typeof record.slug === "string"
      ? [record.slug]
      : [];

  const slugs = Array.from(
    new Set(
      raw
        .filter((value): value is string => typeof value === "string")
        .map((value) => value.trim())
        .filter((value) => value.length > 0 && value.length <= 160)
    )
  ).slice(0, 200);

  if (slugs.length === 0) {
    return NextResponse.json({ error: "No permit slugs provided" }, { status: 400 });
  }

  const permits = await prisma.permit.findMany({
    where: { type: "permit", slug: { in: slugs } },
    select: { id: true },
  });

  if (permits.length > 0) {
    await prisma.savedPermit.createMany({
      data: permits.map((permit) => ({ userId, permitId: permit.id })),
      skipDuplicates: true,
    });
  }

  return NextResponse.json({ items: await listSaved(userId) });
}

/** DELETE /api/permits/saved — clear every saved permit for the account. */
export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  }

  await prisma.savedPermit.deleteMany({ where: { userId: session.user.id } });
  return NextResponse.json({ items: [] });
}
