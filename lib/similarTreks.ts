import { DIFFICULTY_ORDER } from "@/app/components/treks/constants";

export type SimilarTrek = {
  poiId: number;
  geoId: number;
  slug: string;
  name: string;
  rating: number | null;
  price?: number | null;
  photos?: { url: string }[];
  trekDetail: {
    durationDays: number;
    difficulty: string;
    maxAltitudeM: number;
    accommodationType: string | null;
    requiredPermitSlugs: unknown;
  } | null;
};

function permitsOf(trek: SimilarTrek): string[] {
  const raw = trek.trekDetail?.requiredPermitSlugs;
  return Array.isArray(raw) ? (raw as string[]) : [];
}

/** Deterministic similarity used by the "Similar treks" row. */
export function similarityScore(current: SimilarTrek, candidate: SimilarTrek): number {
  const a = current.trekDetail;
  const b = candidate.trekDetail;
  if (!a || !b) return 0;

  let score = 0;

  if (current.geoId === candidate.geoId) score += 3;

  const difficultyA = DIFFICULTY_ORDER[a.difficulty] ?? 0;
  const difficultyB = DIFFICULTY_ORDER[b.difficulty] ?? 0;
  if (difficultyA > 0 && Math.abs(difficultyA - difficultyB) <= 1) score += 2;

  if (Math.abs(a.durationDays - b.durationDays) <= 2) score += 2;
  if (Math.abs(a.maxAltitudeM - b.maxAltitudeM) <= 500) score += 1.5;

  const permitsA = permitsOf(current);
  const permitsB = permitsOf(candidate);
  if (permitsA.some((slug) => permitsB.includes(slug))) score += 1;

  if (a.accommodationType && a.accommodationType === b.accommodationType) score += 0.5;

  return score;
}

/**
 * Top matches first. If fewer than `limit` treks score at all, the remainder is
 * filled with the best-rated treks so the row is never half-empty.
 */
export function rankSimilar<T extends SimilarTrek>(current: SimilarTrek, candidates: T[], limit = 3): T[] {
  const ranked = candidates
    .filter((candidate) => candidate.poiId !== current.poiId)
    .map((candidate) => ({ candidate, score: similarityScore(current, candidate) }))
    .filter((entry) => entry.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.candidate.rating ?? 0) - (a.candidate.rating ?? 0) ||
        a.candidate.poiId - b.candidate.poiId
    )
    .slice(0, limit)
    .map((entry) => entry.candidate);

  if (ranked.length < limit) {
    const fillers = candidates
      .filter(
        (candidate) =>
          candidate.poiId !== current.poiId &&
          !ranked.some((picked) => picked.poiId === candidate.poiId)
      )
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.poiId - b.poiId);
    ranked.push(...fillers.slice(0, limit - ranked.length));
  }

  return ranked;
}
