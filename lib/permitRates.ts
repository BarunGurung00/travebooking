export type PermitTier = "foreigner" | "saarc" | "nepali";

export type PermitRateRow = {
  slug: string;
  name: string;
  rates: Record<PermitTier, string | null>;
  required: Record<PermitTier, boolean | null>;
};

type PermitInput = {
  slug: string;
  name: string;
  costDetails?: unknown;
  requirements?: unknown;
};

const tierFromLabel = (label: string): PermitTier | null => {
  if (/saarc/i.test(label)) return "saarc";
  if (/nepal/i.test(label)) return "nepali";
  if (/foreign/i.test(label)) return "foreigner";
  return null;
};

const boolOrNull = (value: unknown): boolean | null =>
  typeof value === "boolean" ? value : null;

/**
 * Turns a permit's free-form `costDetails` into neutral per-nationality rows.
 * Missing rates stay null (rendered blank); explicit `requirements` flags drive
 * the "Not required" state. "Local Fee"-style labels are intentionally ignored.
 */
export function toRateRows(permits: PermitInput[]): PermitRateRow[] {
  return permits.map((permit) => {
    const rates: Record<PermitTier, string | null> = {
      foreigner: null,
      saarc: null,
      nepali: null,
    };

    const costs = Array.isArray(permit.costDetails) ? permit.costDetails : [];
    for (const cost of costs) {
      if (typeof cost !== "object" || cost === null) continue;
      const entry = cost as { label?: unknown; value?: unknown };
      if (typeof entry.label !== "string" || typeof entry.value !== "string") continue;
      const tier = tierFromLabel(entry.label);
      if (tier && rates[tier] === null) rates[tier] = entry.value;
    }

    const requirements =
      typeof permit.requirements === "object" && permit.requirements !== null
        ? (permit.requirements as Record<string, unknown>)
        : {};

    return {
      slug: permit.slug,
      name: permit.name,
      rates,
      required: {
        foreigner: boolOrNull(requirements.foreigner),
        saarc: boolOrNull(requirements.saarc),
        nepali: boolOrNull(requirements.nepali),
      },
    };
  });
}
