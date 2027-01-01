"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const VISITOR_COOKIE = "mht_visitor";
const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // one year

const ALLOWED_REASONS = new Set([
  "Getting there",
  "Permits",
  "Prices",
  "Gear",
  "Safety",
  "Other",
]);

export type FeedbackResult = { ok: true } | { ok: false; error: string };

/**
 * Anonymous, one-vote-per-visitor page feedback. The visitor id lives in an
 * httpOnly cookie; no personal data is stored. Voting again updates the row.
 */
export async function submitTrekFeedback(input: {
  poiId: number;
  helpful: boolean;
  reasons?: string[];
}): Promise<FeedbackResult> {
  const poiId = Number(input?.poiId);
  if (!Number.isInteger(poiId) || poiId <= 0) {
    return { ok: false, error: "invalid-target" };
  }

  const helpful = input.helpful === true;
  const reasons = Array.isArray(input.reasons)
    ? input.reasons
        .filter((reason): reason is string => typeof reason === "string" && ALLOWED_REASONS.has(reason))
        .slice(0, 6)
    : [];

  const cookieStore = await cookies();
  let visitorId = cookieStore.get(VISITOR_COOKIE)?.value;

  if (!visitorId) {
    visitorId = crypto.randomUUID();
    cookieStore.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: VISITOR_COOKIE_MAX_AGE,
    });
  }

  try {
    await prisma.contentFeedback.upsert({
      where: {
        targetType_targetId_visitorId: {
          targetType: "trek",
          targetId: poiId,
          visitorId,
        },
      },
      create: {
        targetType: "trek",
        targetId: poiId,
        helpful,
        reasons,
        visitorId,
      },
      update: { helpful, reasons },
    });
    return { ok: true };
  } catch (error) {
    console.error("Trek feedback failed:", error);
    return { ok: false, error: "write-failed" };
  }
}
