/**
 * Client-safe helpers + view-model types for permit pages.
 * Keep Prisma imports out of this file: client components import it.
 */
export type PermitCostDetail = { label: string; value: string };

export type PermitRateSummary = {
  id: number;
  nationality: string;
  label: string | null;
  season: string | null;
  days: number | null;
  amount: number | null;
  currency: string | null;
  unit: string | null;
  vatNote: string | null;
  note: string | null;
};

export type PermitSummary = {
  id: number;
  name: string;
  slug: string;
  href: string;
  description: string | null;
  costDetails: PermitCostDetail[];
  rates: PermitRateSummary[];
  validity: string | null;
  arrangedBy: string | null;
  minGroup: number | null;
  guideRequired: boolean | null;
};

export type QuickSummary = { label: string; value: string };

export type PermitPhotoCardData = {
  name: string;
  slug: string;
  href: string;
  imageSrc: string;
  imageAlt: string | null;
  imageCredit: string | null;
  description: string | null;
  fee: string | null;
  validity: string | null;
  categoryName: string;
};

export const ARRANGED_LABELS: Record<string, string> = {
  self: "Self-apply",
  agency: "Agency only",
  both: "Self or agency",
};

export function arrangedLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return ARRANGED_LABELS[value] ?? value;
}

export function permitHref(
  categorySlug: string,
  subcategorySlug: string,
  permitSlug: string
): string {
  return `/Nepal-Permits/${categorySlug}/${subcategorySlug}/${permitSlug}`;
}

export function readCostDetails(raw: unknown): PermitCostDetail[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (typeof item !== "object" || item === null) return [];
    const record = item as Record<string, unknown>;
    const label = typeof record.label === "string" ? record.label : "";
    const value = typeof record.value === "string" ? record.value : "";
    if (!label && !value) return [];
    return [{ label, value }];
  });
}

/** Normalize explicit zero costs to "Free"; a missing row stays unknown. */
export function costValueLabel(value: string): string {
  const normalized = value.trim();
  if (/^(?:free|(?:npr|usd|\$)?\s*0(?:\.0+)?)$/i.test(normalized)) return "Free";
  return value;
}

/** One-line fee string for compact (mobile) rows. */
export function feeText(costDetails: PermitCostDetail[]): string | null {
  if (costDetails.length === 0) return null;
  return costDetails
    .map((cost) => {
      const value = costValueLabel(cost.value);
      if (cost.label && value) return `${cost.label}: ${value}`;
      return value || cost.label;
    })
    .join(" · ");
}

type NationalityKey = "foreigner" | "saarc" | "nepali";

const NATIONALITY_ORDER: NationalityKey[] = ["foreigner", "saarc", "nepali"];
const COST_NATIONALITY_LABELS: Record<NationalityKey, string> = {
  foreigner: "Foreign",
  saarc: "SAARC",
  nepali: "Nepali",
};

function nationalityForCostLabel(label: string): NationalityKey | null {
  if (/foreign/i.test(label)) return "foreigner";
  if (/saarc/i.test(label)) return "saarc";
  if (/nepali/i.test(label)) return "nepali";
  return null;
}

/**
 * Nationality-based cost data often omits a group that pays nothing. Fill only
 * those missing nationality groups with Free; non-nationality fees stay as-is.
 */
export function withFreeNationalityCosts(
  costDetails: PermitCostDetail[]
): PermitCostDetail[] {
  const grouped: Record<NationalityKey, PermitCostDetail[]> = {
    foreigner: [],
    saarc: [],
    nepali: [],
  };
  const others: PermitCostDetail[] = [];
  let hasNationality = false;

  for (const cost of costDetails) {
    const key = nationalityForCostLabel(cost.label ?? "");
    if (key) {
      grouped[key].push(cost);
      hasNationality = true;
    } else {
      others.push(cost);
    }
  }

  if (!hasNationality) return costDetails;

  const rows: PermitCostDetail[] = [];
  for (const key of NATIONALITY_ORDER) {
    if (grouped[key].length > 0) {
      rows.push(...grouped[key]);
    } else {
      rows.push({ label: COST_NATIONALITY_LABELS[key], value: "Free" });
    }
  }
  return [...rows, ...others];
}

/**
 * Same idea for structured rates: fill missing standard nationality buckets only
 * when the rates are using the standard buckets (not "any"/country-specific rows).
 */
export function withFreeNationalityRates(
  rates: PermitRateSummary[]
): PermitRateSummary[] {
  if (rates.length === 0) return rates;

  const standard = new Set<string>(NATIONALITY_ORDER);
  if (rates.some((rate) => !standard.has(rate.nationality))) return rates;

  const grouped = new Map<NationalityKey, PermitRateSummary[]>();
  for (const rate of rates) {
    const key = rate.nationality as NationalityKey;
    const list = grouped.get(key) ?? [];
    list.push(rate);
    grouped.set(key, list);
  }

  let syntheticId = -1;
  const output: PermitRateSummary[] = [];
  for (const key of NATIONALITY_ORDER) {
    const list = grouped.get(key);
    if (list && list.length > 0) {
      output.push(...list);
    } else {
      output.push({
        id: syntheticId--,
        nationality: key,
        label: null,
        season: null,
        days: null,
        amount: 0,
        currency: null,
        unit: null,
        vatNote: null,
        note: null,
      });
    }
  }
  return output;
}

export const RATE_NATIONALITY_LABELS: Record<string, string> = {
  any: "All nationalities",
  foreigner: "International",
  saarc: "SAARC",
  indian: "Indian",
  chinese: "Chinese",
  nepali: "Nepali",
};

export function rateNationalityLabel(value: string): string {
  return RATE_NATIONALITY_LABELS[value] ?? value;
}

export function rateAmountLabel(rate: PermitRateSummary): string {
  if (rate.amount == null) return "Check details";
  if (rate.amount === 0) return "Free";
  return `${rate.currency ? `${rate.currency} ` : ""}${rate.amount.toLocaleString("en-US")}`;
}

export function rateDetailLabel(rate: PermitRateSummary): string | null {
  const parts = [
    rate.label,
    rate.season,
    rate.days != null ? `${rate.days} day${rate.days === 1 ? "" : "s"}` : null,
    rate.unit,
    rate.vatNote,
    rate.note,
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function rateSummaryText(rate: PermitRateSummary): string {
  const detail = rateDetailLabel(rate);
  return `${rateNationalityLabel(rate.nationality)}: ${rateAmountLabel(rate)}${
    detail ? ` (${detail})` : ""
  }`;
}

/** Reads a JSON array of strings (e.g. checkpoint locations). */
export function readStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((value): value is string => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean);
}

/** Day Month Year, e.g. "15 December 2026" — used for content freshness dates. */
export function formatPermitDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Reads the `{ label, value }` quick-summary array used for "At a glance". */
export function readQuickSummary(raw: unknown): QuickSummary[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (typeof item !== "object" || item === null) return [];
    const record = item as Record<string, unknown>;
    const label = typeof record.label === "string" ? record.label : "";
    const value = typeof record.value === "string" ? record.value : "";
    if (!label && !value) return [];
    return [{ label, value }];
  });
}
