"use server";

/**
 * Write path for trek records. These are intentionally UI-agnostic: a future
 * admin panel only needs to collect `TrekWriteInput` and call createTrek /
 * updateTrek. Add the admin auth guard where marked when that panel exists.
 */

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { validateTrekInput, type TrekWriteInput } from "@/lib/trekSchema";

export type WriteResult =
  | { ok: true; poiId: number }
  | { ok: false; errors: string[] };

function detailCreateData(input: TrekWriteInput) {
  return {
    durationDays: input.durationDays,
    difficulty: input.difficulty,
    maxAltitudeM: input.maxAltitudeM,
    distanceKm: input.distanceKm ?? null,
    startPoint: input.startPoint,
    endPoint: input.endPoint,
    bestSeasons: input.bestSeasons,
    accommodationType: input.accommodationType ?? null,
    routeSummary: input.routeSummary ?? null,
    requiredPermitSlugs: input.requiredPermitSlugs,
    itinerary: input.itinerary === null || input.itinerary === undefined
      ? Prisma.JsonNull
      : (input.itinerary as Prisma.InputJsonValue),
    startAltitudeM: input.startAltitudeM ?? null,
    endAltitudeM: input.endAltitudeM ?? null,
    highPointName: input.highPointName ?? null,
    highPointM: input.highPointM ?? null,
    destinationName: input.destinationName ?? null,
    destinationM: input.destinationM ?? null,
    routeType: input.routeType ?? null,
    maxSleepingM: input.maxSleepingM ?? null,
    guideRequired: input.guideRequired ?? null,
    difficultyNote: input.difficultyNote ?? null,
    status: input.status ?? "published",
    verifiedAt: input.verifiedAt ? new Date(input.verifiedAt) : null,
    seoTitle: input.seoTitle ?? null,
    seoDescription: input.seoDescription ?? null,
  };
}

function sectionsToWrite(input: TrekWriteInput) {
  return Object.entries(input.sections ?? {})
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ({ key, value }));
}

async function writeSections(
  tx: Prisma.TransactionClient,
  poiId: number,
  input: TrekWriteInput
) {
  for (const { key, value } of sectionsToWrite(input)) {
    if (value === null) {
      await tx.trekSection.deleteMany({ where: { poiId, key } });
      continue;
    }
    await tx.trekSection.upsert({
      where: { poiId_key: { poiId, key } },
      create: {
        poiId,
        key,
        data: value as Prisma.InputJsonValue,
        isDemo: false,
        verifiedAt: input.verifiedAt ? new Date(input.verifiedAt) : null,
      },
      update: {
        data: value as Prisma.InputJsonValue,
        isDemo: false,
        verifiedAt: input.verifiedAt ? new Date(input.verifiedAt) : null,
      },
    });
  }
}

async function writePhotos(
  tx: Prisma.TransactionClient,
  poiId: number,
  input: TrekWriteInput
) {
  if (input.photos === undefined) return;
  await tx.trekPhoto.deleteMany({ where: { poiId } });
  if (input.photos.length > 0) {
    await tx.trekPhoto.createMany({
      data: input.photos.map((photo, index) => ({
        poiId,
        url: photo.url,
        alt: photo.alt ?? null,
        sortOrder: photo.sortOrder ?? index,
        isCover: photo.isCover === true || index === 0,
      })),
    });
  }
}

// TODO(admin): gate both actions behind an admin role check.
export async function createTrek(raw: unknown): Promise<WriteResult> {
  const parsed = validateTrekInput(raw);
  if (!parsed.ok) return parsed;
  const input = parsed.value;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const geo = await tx.geo.findUnique({ where: { geoId: input.geoId } });
      if (!geo) throw new Error("geoId does not exist");

      const existing = await tx.poi.findUnique({
        where: { geoId_slug: { geoId: input.geoId, slug: input.slug } },
        select: { poiId: true },
      });
      if (existing) throw new Error("A trek with this slug already exists in that region");

      const poi = await tx.poi.create({
        data: {
          geoId: input.geoId,
          category: "trek",
          name: input.name,
          slug: input.slug,
          description: input.description ?? null,
          price: input.price ?? null,
          rating: input.rating ?? null,
        },
      });

      await tx.trekDetail.create({
        data: { poiId: poi.poiId, ...detailCreateData(input) },
      });

      await writeSections(tx, poi.poiId, input);
      await writePhotos(tx, poi.poiId, input);

      return { poiId: poi.poiId };
    });

    revalidatePath("/Treks");
    revalidatePath(`/Trek_Review-g${input.geoId}-d${result.poiId}-${input.slug}`);
    return { ok: true, poiId: result.poiId };
  } catch (error) {
    return { ok: false, errors: [error instanceof Error ? error.message : "Could not create trek"] };
  }
}

export async function updateTrek(poiIdRaw: number, raw: unknown): Promise<WriteResult> {
  const poiId = Number(poiIdRaw);
  if (!Number.isInteger(poiId) || poiId <= 0) {
    return { ok: false, errors: ["Invalid trek id"] };
  }

  const parsed = validateTrekInput(raw);
  if (!parsed.ok) return parsed;
  const input = parsed.value;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.poi.findUnique({
        where: { poiId },
        select: { poiId: true, geoId: true, slug: true },
      });
      if (!current) throw new Error("Trek not found");

      const geo = await tx.geo.findUnique({ where: { geoId: input.geoId } });
      if (!geo) throw new Error("geoId does not exist");

      if (input.geoId !== current.geoId || input.slug !== current.slug) {
        const clash = await tx.poi.findUnique({
          where: { geoId_slug: { geoId: input.geoId, slug: input.slug } },
          select: { poiId: true },
        });
        if (clash && clash.poiId !== poiId) {
          throw new Error("A trek with this slug already exists in that region");
        }
      }

      await tx.poi.update({
        where: { poiId },
        data: {
          geoId: input.geoId,
          name: input.name,
          slug: input.slug,
          description: input.description ?? null,
          price: input.price ?? null,
          rating: input.rating ?? null,
        },
      });

      const detail = detailCreateData(input);
      await tx.trekDetail.upsert({
        where: { poiId },
        create: { poiId, ...detail },
        update: {
          ...detail,
          // `undefined` means "leave the existing itinerary alone"
          ...(input.itinerary === undefined
            ? {}
            : {
                itinerary:
                  input.itinerary === null
                    ? Prisma.JsonNull
                    : (input.itinerary as Prisma.InputJsonValue),
              }),
        },
      });

      await writeSections(tx, poiId, input);
      await writePhotos(tx, poiId, input);

      return {
        geoId: input.geoId,
        slug: input.slug,
        previousGeoId: current.geoId,
        previousSlug: current.slug,
      };
    });

    revalidatePath("/Treks");
    revalidatePath(`/Trek_Review-g${result.geoId}-d${poiId}-${result.slug}`);
    if (result.previousSlug !== result.slug || result.previousGeoId !== result.geoId) {
      revalidatePath(`/Trek_Review-g${result.previousGeoId}-d${poiId}-${result.previousSlug}`);
    }
    return { ok: true, poiId };
  } catch (error) {
    return { ok: false, errors: [error instanceof Error ? error.message : "Could not update trek"] };
  }
}
