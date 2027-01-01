import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  CalendarClock,
  Check,
  ExternalLink,
  MapPin,
  X,
} from "lucide-react";
import { getPermitDetail } from "@/lib/permitDetail";
import {
  arrangedLabel,
  costValueLabel,
  feeText,
  formatPermitDate,
  rateAmountLabel,
  rateNationalityLabel,
  readCostDetails,
  readQuickSummary,
  readStringArray,
  withFreeNationalityCosts,
  withFreeNationalityRates,
  type PermitCostDetail,
  type PermitRateSummary,
} from "@/lib/permitDisplay";
import { SAARC_RATE_COUNTRIES } from "@/lib/saarc";
import { SITE_URL } from "@/lib/site";
import PermitBreadcrumbs from "@/app/components/permits/PermitBreadcrumbs";
import PermitBookmarkButton from "@/app/components/permits/PermitBookmarkButton";
import ConnectedCard from "@/app/components/permits/ConnectedCard";
import PermitGallery from "@/app/components/permits/PermitGallery";
import PermitRouteGallery from "@/app/components/permits/PermitRouteGallery";
import PermitInfoTip from "@/app/components/permits/PermitInfoTip";
import PermitJumpLink from "@/app/components/permits/PermitJumpLink";
import PermitFeedbackForm from "@/app/components/permits/PermitFeedbackForm";

type ApprovalChain = { steps: string[]; leadTimeDays: string };
type PriceGroupKey = "foreigner" | "saarc" | "nepali";
type PriceGroup = { key: PriceGroupKey; label: string; price: string; sublabel: string | null };
const PRICE_GROUP_DEFS: Array<{ key: PriceGroupKey; label: string }> = [
  { key: "foreigner", label: "Foreign" },
  { key: "saarc", label: "SAARC" },
  { key: "nepali", label: "Nepali" },
];
type OverlapLink = { label: string; href: string };
type OverlapNotes = {
  replaces: string[];
  combineWith: string[];
  warnings: string[];
  links: OverlapLink[];
};
type PermitFaq = { q: string; a: string };

function readApprovalChain(raw: unknown): ApprovalChain | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const steps = Array.isArray(record.steps)
    ? record.steps.filter((step): step is string => typeof step === "string")
    : [];
  const leadTimeDays = typeof record.leadTimeDays === "string" ? record.leadTimeDays : "";
  return steps.length > 0 || leadTimeDays ? { steps, leadTimeDays } : null;
}

function readOverlapNotes(raw: unknown): OverlapNotes | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  const readList = (value: unknown) =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  const links = Array.isArray(record.links)
    ? record.links.flatMap((item): OverlapLink[] => {
        if (!item || typeof item !== "object") return [];
        const link = item as Record<string, unknown>;
        return typeof link.label === "string" && typeof link.href === "string"
          ? [{ label: link.label, href: link.href }]
          : [];
      })
    : [];
  const notes: OverlapNotes = {
    replaces: readList(record.replaces),
    combineWith: readList(record.combineWith),
    warnings: readList(record.warnings),
    links,
  };
  return notes.replaces.length > 0 ||
    notes.combineWith.length > 0 ||
    notes.warnings.length > 0 ||
    notes.links.length > 0
    ? notes
    : null;
}

function readFaqs(raw: unknown): PermitFaq[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    return typeof record.q === "string" && typeof record.a === "string"
      ? [{ q: record.q, a: record.a }]
      : [];
  });
}

function money(amount: number | null | undefined, currency: string | null | undefined): string {
  if (amount == null) return "—";
  if (amount === 0) return "Free";
  return `${currency ? `${currency} ` : ""}${amount.toLocaleString("en-US")}`;
}

function rateNationalityDisplay(nationality: string, label: string | null = null): string {
  if (nationality === "foreigner") return "Foreign";
  if (nationality === "any" && label) return label;
  return rateNationalityLabel(nationality);
}

function rateMetaLabel(rate: {
  label: string | null;
  season: string | null;
  days: number | null;
  unit: string | null;
  note: string | null;
}): string | null {
  const parts = [
    rate.label,
    rate.season,
    rate.days != null ? `${rate.days} day${rate.days === 1 ? "" : "s"}` : null,
    rate.unit,
    rate.note,
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : null;
}

function parseCostAmount(value: string): { amount: number; currency: string | null } | null {
  const cleaned = value.replace(/,/g, "").trim();
  if (/^free$/i.test(cleaned)) return { amount: 0, currency: null };
  const match = cleaned.match(/(NPR|USD|\$)?\s*(\d+(?:\.\d+)?)/i);
  if (!match) return null;
  return {
    amount: Number(match[2]),
    currency: match[1] === "$" ? "USD" : (match[1]?.toUpperCase() ?? null),
  };
}

function costRange(
  amounts: Array<{ amount: number; currency: string | null }>
): string | null {
  const valid = amounts.filter((item) => Number.isFinite(item.amount));
  if (valid.length === 0) return null;

  const currencies = new Set(
    valid
      .map((item) => item.currency)
      .filter((currency): currency is string => Boolean(currency))
  );
  if (currencies.size > 1) return null;

  const currency = Array.from(currencies)[0] ?? null;
  const min = Math.min(...valid.map((item) => item.amount));
  const max = Math.max(...valid.map((item) => item.amount));
  if (!currency && max > 0) return null;

  const format = (amount: number) => {
    if (amount === 0) return "Free";
    return `${currency ? `${currency} ` : ""}${amount.toLocaleString("en-US")}`;
  };

  if (min === max) return format(min);
  if (min === 0) return `Free – ${format(max)}`;
  return `${format(min)} – ${max.toLocaleString("en-US")}`;
}

function costGroupKey(label: string): PriceGroupKey | null {
  const value = label.toLowerCase();
  if (value.includes("foreign")) return "foreigner";
  if (value.includes("saarc")) return "saarc";
  if (value.includes("nepali")) return "nepali";
  return null;
}

function summarizeRateLabels(labels: Array<string | null>): string | null {
  const cleaned = labels
    .map((label) => label?.trim())
    .filter((label): label is string => Boolean(label));
  if (cleaned.length === 0) return null;
  if (cleaned.length === 1) return cleaned[0];

  const dayValues = cleaned.map((label) => /^(\d+)\s*days?$/i.exec(label)?.[1] ?? null);
  if (dayValues.every((value): value is string => value !== null)) {
    return `${dayValues.join(" / ")} days`;
  }
  return cleaned.join(" / ");
}

function buildRatePriceGroups(rates: PermitRateSummary[]): PriceGroup[] {
  return PRICE_GROUP_DEFS.map(({ key, label }) => {
    const group = rates.filter((rate) => rate.nationality === key);
    if (group.length === 0) return { key, label, price: "Free", sublabel: null };

    if (group.length === 1) {
      const rate = group[0];
      const notRequired = Boolean(rate.label && /not required/i.test(rate.label));
      const price = notRequired ? "Not required" : rateAmountLabel(rate);
      const labelText = rate.label?.trim() || rate.unit?.trim() || null;
      const noteText = rate.note?.trim() || null;
      const sublabel = notRequired
        ? noteText ?? null
        : [labelText, noteText].filter(Boolean).join(" · ") || rate.unit?.trim() || null;
      return { key, label, price, sublabel };
    }

    const amounts = group
      .filter((rate): rate is PermitRateSummary & { amount: number } => rate.amount != null)
      .map((rate) => ({
        amount: rate.amount,
        currency: rate.currency?.trim().toUpperCase() || null,
      }));
    const price = costRange(amounts) ?? rateAmountLabel(group[0]);
    const labels = summarizeRateLabels(group.map((rate) => rate.label));
    const notes = Array.from(
      new Set(
        group
          .map((rate) => rate.note?.trim())
          .filter((note): note is string => Boolean(note))
      )
    );
    return {
      key,
      label,
      price,
      sublabel:
        [labels, notes.join(" · ")].filter(Boolean).join(" · ") ||
        group[0].unit?.trim() ||
        null,
    };
  });
}

function splitCostDetailValue(value: string): { price: string; sublabel: string | null } {
  const trimmed = value.trim();
  const slash = /^(.+?)\s*\/\s*(.+)$/.exec(trimmed);
  if (slash) {
    return { price: slash[1].trim(), sublabel: slash[2].trim() };
  }
  const parenthetical = /^(.+?)\s*\(([^)]+)\)$/.exec(trimmed);
  if (parenthetical) {
    return { price: parenthetical[1].trim(), sublabel: parenthetical[2].trim() };
  }
  return { price: trimmed, sublabel: null };
}

function buildCostDetailPriceGroups(rows: PermitCostDetail[]): PriceGroup[] {
  return PRICE_GROUP_DEFS.map(({ key, label }) => {
    const group = rows.filter((row) => costGroupKey(row.label ?? "") === key);
    if (group.length === 0) return { key, label, price: "Free", sublabel: null };

    if (group.length === 1) {
      const value = group[0].value.trim();
      if (/^not required$/i.test(value)) {
        return { key, label, price: "Not required", sublabel: null };
      }
      const split = splitCostDetailValue(value);
      return {
        key,
        label,
        price: costValueLabel(split.price),
        sublabel: split.sublabel,
      };
    }

    const amounts = group
      .map((row) => parseCostAmount(row.value))
      .filter((item): item is { amount: number; currency: string | null } => item !== null);

    return {
      key,
      label,
      price: costRange(amounts) ?? costValueLabel(group[0].value),
      sublabel: null,
    };
  });
}

function visibleCaption(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.replace(/\s*\([^)]*og:image[^)]*\)/gi, "").trim();
  return cleaned || null;
}

const NOTE_STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "over", "under",
  "near", "inside", "outside", "after", "before", "around", "about", "your", "you",
  "are", "was", "were", "been", "being", "have", "has", "had", "can", "could", "may",
  "might", "will", "would", "should", "must", "not", "also", "here", "need", "needed",
  "required", "only", "any", "all", "but", "per", "via", "they", "them", "their",
]);

function noteDuplicatesOverlap(note: string, overlapNotes: OverlapNotes): boolean {
  const overlapText = [
    ...overlapNotes.replaces,
    ...overlapNotes.combineWith,
    ...overlapNotes.warnings,
  ].join(" ");
  const tokenize = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .split(/\s+/)
      .filter(Boolean);

  const noteTokens = new Set(
    tokenize(note).filter((token) => token.length > 2 && !NOTE_STOPWORDS.has(token))
  );
  if (noteTokens.size === 0) return true;

  const overlapTokens = new Set(tokenize(overlapText));
  let matches = 0;
  for (const token of noteTokens) {
    if (overlapTokens.has(token)) matches += 1;
  }
  const ratio = matches / noteTokens.size;
  return matches >= 2 ? ratio >= 0.25 : ratio >= 0.6;
}

const LOCATION_MODE_COPY: Record<string, string> = {
  any_one: "Pick either option below—you only need to buy this permit once.",
  in_sequence: "Complete these steps in order.",
  region_dependent:
    "Buy in advance where possible to avoid double fees at trail checkpoints.",
  agency_only:
    "Your registered agency must file this permit before you reach the trail — there is no counter for on-the-spot purchase.",
};
const DEFAULT_LOCATION_COPY =
  "Use an official counter, checkpoint, or your registered agency.";

const DURATION_TYPE_LABELS: Record<string, string> = {
  flat_entry: "Flat entry",
  per_day: "Per day",
  per_week: "Per week",
  fixed_window: "Fixed window",
  custom: "Custom",
};

function durationTypeLabel(value: string): string {
  const key = value.trim();
  return DURATION_TYPE_LABELS[key] ?? key.replace(/_/g, " ");
}

function daysLabel(days: number): string {
  return `${days} day${days === 1 ? "" : "s"}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; subcategory: string; slug: string }>;
}): Promise<Metadata> {
  const { category: categorySlug, subcategory: subcategorySlug, slug: permitSlug } = await params;
  const data = await getPermitDetail(categorySlug, subcategorySlug, permitSlug);
  if (!data) return { title: "Nepal Permits — MyHimalayanTrip" };

  const { category, subcategory, permit } = data;
  const landmark = permit.images.find((image) => image.kind === "landmark");
  const imageSource =
    landmark?.src ?? subcategory.imageSrc ?? category.imageSrc ?? null;
  const imageUrl = imageSource
    ? imageSource.startsWith("http")
      ? imageSource
      : `${SITE_URL}${imageSource}`
    : null;
  const path = `/Nepal-Permits/${category.slug}/${subcategory.slug}/${permit.slug}`;
  const title = `${permit.name} — ${subcategory.name} | MyHimalayanTrip`;
  const description =
    permit.description ??
    `Fees, rules, documents and where to get the ${permit.name} in Nepal.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}${path}`,
      type: "article",
      images: imageUrl ? [{ url: imageUrl, alt: landmark?.alt ?? permit.name }] : undefined,
    },
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  };
}

export default async function PermitDetailPage({
  params,
}: {
  params: Promise<{ category: string; subcategory: string; slug: string }>;
}) {
  const {
    category: categorySlug,
    subcategory: subcategorySlug,
    slug: permitSlug,
  } = await params;
  const data = await getPermitDetail(categorySlug, subcategorySlug, permitSlug);
  if (!data) notFound();

  const { category, subcategory, permit, relatedPermits, relatedTreks } = data;

  const whoNeeds = readStringArray(permit.whoNeeds);
  const whoDoesnt = readStringArray(permit.whoDoesnt);
  const whereToGet = readStringArray(permit.whereToGet);
  const documents = readStringArray(permit.documents);
  const checkpoints = readStringArray(permit.checkpoints ?? permit.checkedAt);
  const advanceNationalities = readStringArray(permit.advanceNationalities);
  const advanceApplicationNote = permit.advanceApplicationNote?.trim() || null;
  const faqs = readFaqs(permit.faqs);
  const approvalChain = readApprovalChain(permit.approvalChain);
  const overlapNotes = readOverlapNotes(permit.overlapNotes);
  const arranged = arrangedLabel(permit.arrangedBy);

  const costDetails = readCostDetails(permit.costDetails);
  const baseRates = permit.rates.filter((rate) => !rate.season?.trim());
  const seasonalRates = permit.rates.filter((rate) => Boolean(rate.season?.trim()));

  const costRows =
    baseRates.length > 0
      ? withFreeNationalityRates(baseRates).map((rate) => ({
          label: rateNationalityDisplay(rate.nationality, rate.label),
          value: rateAmountLabel(rate),
          detail: rateMetaLabel(rate),
          saarc: rate.nationality === "saarc",
        }))
      : withFreeNationalityCosts(costDetails).map((cost) => ({
          label: cost.label || "Cost",
          value: costValueLabel(cost.value),
          detail: null,
          saarc: cost.label?.toUpperCase() === "SAARC",
        }));

  const canUseRatePriceGroups =
    baseRates.length > 0 &&
    baseRates.some(
      (rate) => rate.nationality === "foreigner" || rate.nationality === "saarc"
    ) &&
    baseRates.every((rate) => ["foreigner", "saarc", "nepali"].includes(rate.nationality));
  const canUseCostDetailPriceGroups =
    costDetails.length > 0 &&
    costDetails.every((row) => costGroupKey(row.label ?? "") !== null);
  const priceGroups = canUseRatePriceGroups
    ? buildRatePriceGroups(withFreeNationalityRates(baseRates))
    : canUseCostDetailPriceGroups
      ? buildCostDetailPriceGroups(withFreeNationalityCosts(costDetails))
      : null;

  const durationFeeRows = baseRates
    .filter((rate) => rate.nationality === "foreigner" && rate.amount != null)
    .map((rate) => ({
      duration:
        rate.label?.trim() || (rate.days != null ? daysLabel(rate.days) : null),
      fee: rateAmountLabel(rate),
    }))
    .filter(
      (row): row is { duration: string; fee: string } => Boolean(row.duration)
    );
  const useDurationMatrix =
    permit.durationType === "fixed_window" && durationFeeRows.length > 1;
  const exemptionPriceGroups = useDurationMatrix
    ? (priceGroups?.filter((group) => group.key !== "foreigner") ?? [])
    : [];

  const vatNotes = Array.from(
    new Set(
      permit.rates
        .map((rate) => rate.vatNote?.trim())
        .filter((note): note is string => Boolean(note))
    )
  );
  const vatNote = permit.vatNote?.trim() || vatNotes.join(" · ") || null;

  const seasonalGroups = new Map<string, typeof seasonalRates>();
  for (const rate of seasonalRates) {
    const list = seasonalGroups.get(rate.nationality) ?? [];
    list.push(rate);
    seasonalGroups.set(rate.nationality, list);
  }

  const groupParts: string[] = [];
  if (permit.minGroup != null) groupParts.push(`Minimum group ${permit.minGroup}`);
  if (permit.guideRequired === true) groupParts.push("Guide required");
  else if (permit.guideRequired === false) groupParts.push("No guide required");
  if (permit.groupNote?.trim()) groupParts.push(permit.groupNote.trim());
  if (permit.guideRatio?.trim()) groupParts.push(permit.guideRatio.trim());
  if (permit.garbageDeposit?.trim()) groupParts.push(permit.garbageDeposit.trim());
  const groupCue = groupParts.length > 0 ? groupParts.join(" · ") : null;

  const reentryRule = permit.reentryRule?.trim() || null;
  const paymentMethod = permit.paymentMethod?.trim() || null;

  const metaCells: Array<{
    label: string;
    value: string;
    note?: string;
    info?: React.ReactNode;
  }> = [];
  if (permit.validity) {
    metaCells.push({
      label: "Validity",
      value: permit.validity,
      note: reentryRule ?? undefined,
      info: (
        <PermitInfoTip label="Validity">
          <span className="block">
            • <strong>Single entry:</strong> good for one continuous visit. Leaving the
            park ends the permit; re-entering requires a new one.
          </span>
          <span className="mt-1 block">
            • <strong>Duration:</strong> how long that entry lasts — usually the length
            of the trek.
          </span>
          {reentryRule && (
            <span className="mt-1 block">
              • <strong>Re-entry:</strong> {reentryRule}
            </span>
          )}
        </PermitInfoTip>
      ),
    });
  }
  if (vatNote) {
    metaCells.push({
      label: "VAT & surcharges",
      value: vatNote,
      info: (
        <PermitInfoTip label="VAT & surcharges">
          <span className="block">
            • <strong>VAT:</strong> some park fees exclude 13% VAT while others quote
            the final total.
          </span>
          <span className="mt-1 block">
            • <strong>Counter total:</strong> check the rate note and the amount you
            are actually asked to pay.
          </span>
        </PermitInfoTip>
      ),
    });
  }
  if (permit.childPolicy) {
    metaCells.push({ label: "Children", value: permit.childPolicy });
  }
  if (groupCue) {
    metaCells.push({
      label: "Group & guide",
      value: groupCue,
      info: (
        <PermitInfoTip label="Group & guide rules">
          <span className="block">
            • <strong>Group size:</strong> some routes require a minimum number of
            trekkers.
          </span>
          <span className="mt-1 block">
            • <strong>Guide:</strong> a licensed guide or agency may be mandatory.
          </span>
          <span className="mt-1 block">
            • <strong>Season:</strong> rules can vary by route and time of year; confirm
            with the issuing office or your agency.
          </span>
        </PermitInfoTip>
      ),
    });
  }

  const constraintRows: Array<{ label: string; value: string }> = [];
  if (permit.durationType?.trim()) {
    constraintRows.push({
      label: "Duration type",
      value: durationTypeLabel(permit.durationType),
    });
  }
  if (permit.baseDurationDays != null) {
    constraintRows.push({
      label: "Base duration",
      value: daysLabel(permit.baseDurationDays),
    });
  }
  if (permit.maxDurationDays != null) {
    constraintRows.push({
      label: "Maximum duration",
      value: daysLabel(permit.maxDurationDays),
    });
  }
  if (permit.advanceNoticeDays?.trim()) {
    constraintRows.push({
      label: "Advance notice",
      value: permit.advanceNoticeDays.trim(),
    });
  }

  const nrnPolicy = permit.nrnPolicy?.trim() || null;
  const noteText = permit.notes?.trim() || null;
  const showNotes =
    Boolean(noteText) &&
    !(overlapNotes && noteText && noteDuplicatesOverlap(noteText, overlapNotes));

  const locationSubtitle = permit.locationMode
    ? (LOCATION_MODE_COPY[permit.locationMode] ?? DEFAULT_LOCATION_COPY)
    : DEFAULT_LOCATION_COPY;

  const quickSummary = readQuickSummary(permit.quickSummary);
  const quickValue = (label: string) =>
    quickSummary.find((item) => item.label.toLowerCase() === label.toLowerCase())?.value ?? null;
  const quickWho = quickValue("who") ?? whoNeeds[0] ?? null;
  const rateAmounts = permit.rates
    .filter(
      (rate) =>
        rate.amount != null && !(rate.label && /not required/i.test(rate.label))
    )
    .map((rate) => ({
      amount: rate.amount as number,
      currency: rate.currency?.trim().toUpperCase() || null,
    }));
  const costDetailAmounts = costRows
    .map((row) => parseCostAmount(row.value))
    .filter((item): item is { amount: number; currency: string | null } => item !== null);
  const quickCost =
    costRange(rateAmounts) ??
    costRange(costDetailAmounts) ??
    quickValue("cost") ??
    feeText(costDetails);

  const documentImages = (permit.images.filter((image) => image.kind === "document").length > 0
    ? permit.images.filter((image) => image.kind === "document")
    : permit.imageSrc
      ? [
          {
            id: 0,
            src: permit.imageSrc,
            alt: permit.imageAlt,
            caption: permit.imageCaption,
            credit: permit.imageCredit,
          },
        ]
      : []
  ).map((image) => ({
    id: image.id,
    src: image.src,
    alt: image.alt,
    caption: visibleCaption(image.caption),
    credit: image.credit,
  }));

  const landmarkImages = permit.images
    .filter((image) => image.kind === "landmark")
    .map((image) => ({
      id: image.id,
      src: image.src,
      alt: image.alt,
      caption: visibleCaption(image.caption),
      credit: image.credit,
    }));
  const landmarkImage = permit.images.find((image) => image.kind === "landmark") ?? null;
  const displayDate = permit.lastVerified ?? permit.updatedAt;
  const dateLabel = permit.lastVerified ? "Last verified" : "Last updated";
  const hasVisuals = documentImages.length > 0;
  const hasRoutePreview = landmarkImages.length > 0 || checkpoints.length > 0;

  const pageUrl = `${SITE_URL}/Nepal-Permits/${category.slug}/${subcategory.slug}/${permit.slug}`;
  const landmarkUrl = landmarkImage
    ? landmarkImage.src.startsWith("http")
      ? landmarkImage.src
      : `${SITE_URL}${landmarkImage.src}`
    : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          {
            "@type": "ListItem",
            position: 2,
            name: "Nepal Permits",
            item: `${SITE_URL}/Nepal-Permits`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name: category.name,
            item: `${SITE_URL}/Nepal-Permits/${category.slug}`,
          },
          {
            "@type": "ListItem",
            position: 4,
            name: subcategory.name,
            item: `${SITE_URL}/Nepal-Permits/${category.slug}/${subcategory.slug}`,
          },
          {
            "@type": "ListItem",
            position: 5,
            name: permit.name,
            item: pageUrl,
          },
        ],
      },
      {
        "@type": "WebPage",
        "@id": pageUrl,
        url: pageUrl,
        name: permit.name,
        description: permit.description ?? undefined,
        isPartOf: { "@type": "WebSite", name: "MyHimalayanTrip", url: SITE_URL },
        ...(landmarkUrl
          ? {
              primaryImageOfPage: {
                "@type": "ImageObject",
                url: landmarkUrl,
                caption: landmarkImage?.caption ?? undefined,
                creditText: landmarkImage?.credit ?? undefined,
              },
            }
          : {}),
      },
    ],
  };

  return (
    <div className="mx-auto min-w-0 w-full max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <PermitBreadcrumbs
        items={[
          { label: "Home", href: "/" },
          { label: "Nepal Permits", href: "/Nepal-Permits" },
          { label: category.name, href: `/Nepal-Permits/${category.slug}` },
          {
            label: subcategory.name,
            href: `/Nepal-Permits/${category.slug}/${subcategory.slug}`,
          },
          { label: permit.name },
        ]}
      />

      <header>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {permit.name}
          </h1>
          <div className="shrink-0">
            <PermitBookmarkButton permitId={permit.slug} />
          </div>
        </div>

        <p className="mt-2 max-w-3xl text-base leading-7 text-slate-600">
          {permit.description ?? "Yet to be added"}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden />
            {dateLabel}: {formatPermitDate(displayDate)}
          </span>
          <PermitJumpLink
            href="#feedback"
            className="font-bold text-sky-600 hover:text-sky-800 hover:underline"
          >
            Report outdated info ↓
          </PermitJumpLink>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {quickWho && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
              <span className="text-[10px] font-black uppercase tracking-wide text-sky-600">
                WHO
              </span>
              {quickWho}
            </span>
          )}

          {quickCost && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
              <span className="text-[10px] font-black uppercase tracking-wide text-sky-600">
                COST
              </span>
              {quickCost}
              <PermitInfoTip label="Cost by nationality">
                <span className="block">
                  • <strong>Nationality:</strong> Foreign, SAARC, and Nepali rates can
                  differ.
                </span>
                <span className="mt-1 block">
                  • <strong>Season &amp; duration:</strong> fees change by season and
                  number of days.
                </span>
                <span className="mt-1 block">
                  • <strong>Range:</strong> this quick figure spans the listed nationality
                  tiers.
                </span>
              </PermitInfoTip>
            </span>
          )}

          {(whereToGet.length > 0 || permit.locations.length > 0) && (
            <PermitJumpLink
              href="#where-to-get"
              className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800 hover:bg-sky-100"
            >
              <span className="text-[10px] font-black uppercase tracking-wide text-sky-600">
                WHERE
              </span>
              <span aria-hidden>↓</span>
            </PermitJumpLink>
          )}

          {arranged && (
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">
              <span className="text-[10px] font-black uppercase tracking-wide text-sky-600">
                ARRANGED BY
              </span>
              {arranged}
              <PermitInfoTip label="Arranged by">
                <span className="block">
                  • <strong>Self-apply:</strong> apply directly at the official counter,
                  checkpoint, or portal.
                </span>
                <span className="mt-1 block">
                  • <strong>Agency only:</strong> must go through a registered Nepali
                  trekking agency.
                </span>
                <span className="mt-1 block">
                  • <strong>Self or agency:</strong> either route works.
                </span>
              </PermitInfoTip>
            </span>
          )}
        </div>
      </header>

      {hasVisuals && (
        <section className="mt-6">
          <div className="max-w-3xl">
            <h2 className="text-lg font-extrabold text-slate-900">
              What the paper looks like
            </h2>
            <div className="mt-2">
              <PermitGallery name={permit.name} images={documentImages} />
            </div>
          </div>
        </section>
      )}

      {permit.longDescription && (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-slate-900">Overview</h2>
          <div className="mt-2 max-w-5xl space-y-3 text-base leading-7 text-slate-700">
            {permit.longDescription.split("\n\n").map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-lg font-extrabold text-slate-900">
          <span className="inline-flex items-center gap-1">
            Cost &amp; fees
            <PermitInfoTip label="Cost notes">
              <span className="block">
                • <strong>Fees:</strong> vary by nationality, season, and duration.
              </span>
              <span className="mt-1 block">
                • <strong>VAT &amp; surcharges:</strong> shown below where available.
              </span>
              <span className="mt-1 block">
                • <strong>Extra days:</strong> priced in the season table.
              </span>
            </PermitInfoTip>
          </span>
        </h2>

        {useDurationMatrix ? (
          <div className="mt-2 max-w-4xl">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="bg-slate-50">
                  <tr className="text-xs text-slate-500">
                    <th className="border-b border-slate-200 px-4 py-2 font-semibold">
                      Duration
                    </th>
                    <th className="border-b border-l border-slate-200 px-4 py-2 font-semibold">
                      Foreign fee
                    </th>
                    {reentryRule && (
                      <th className="border-b border-l border-slate-200 px-4 py-2 font-semibold">
                        Entry
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {durationFeeRows.map((row) => (
                    <tr
                      key={row.duration}
                      className="border-b border-slate-200 last:border-b-0"
                    >
                      <td className="px-4 py-2 font-semibold text-slate-800">
                        {row.duration}
                      </td>
                      <td className="border-l border-slate-200 px-4 py-2 font-semibold text-slate-900">
                        {row.fee}
                      </td>
                      {reentryRule && (
                        <td className="border-l border-slate-200 px-4 py-2 text-slate-600">
                          {reentryRule}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {exemptionPriceGroups.length > 0 && (
              <p className="mt-2 text-xs leading-5 text-slate-500">
                {exemptionPriceGroups.map((group, index) => (
                  <span
                    key={group.key}
                    className={index > 0 ? "ml-3 inline-block" : "inline-block"}
                  >
                    <span className="font-semibold text-slate-600">
                      {group.label}
                      {group.key === "saarc" && (
                        <PermitInfoTip label="SAARC countries">
                          <strong>SAARC countries:</strong>{" "}
                          {SAARC_RATE_COUNTRIES.join(", ")}. SAARC rates apply to these
                          nationals; Nepal has its own rate.
                        </PermitInfoTip>
                      )}
                    </span>
                    : {group.price}
                    {group.sublabel ? ` — ${group.sublabel}` : ""}
                  </span>
                ))}
              </p>
            )}
          </div>
        ) : priceGroups ? (
          <div className="mt-2 grid max-w-4xl grid-cols-3 divide-x divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {priceGroups.map((group) => (
              <div key={group.key} className="min-w-0 px-3 py-3 sm:px-4">
                <div className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    {group.label}
                    {group.key === "saarc" && (
                      <PermitInfoTip label="SAARC countries">
                        <strong>SAARC countries:</strong>{" "}
                        {SAARC_RATE_COUNTRIES.join(", ")}. SAARC rates apply to these
                        nationals; Nepal has its own rate.
                      </PermitInfoTip>
                    )}
                  </span>
                </div>
                <div className="mt-1 break-words text-sm font-extrabold leading-5 text-slate-900 sm:text-base">
                  {group.price}
                </div>
                {group.sublabel && (
                  <div className="mt-0.5 break-words text-[10px] leading-4 text-slate-400 sm:text-[11px]">
                    {group.sublabel}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : costRows.length > 0 ? (
          <ul className="mt-2 max-w-3xl divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
            {costRows.map((row, index) => (
              <li
                key={`${row.label}-${index}`}
                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3"
              >
                <span className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700">
                    {row.label}
                    {row.saarc && (
                      <PermitInfoTip label="SAARC countries">
                        <strong>SAARC countries:</strong>{" "}
                        {SAARC_RATE_COUNTRIES.join(", ")}. SAARC rates apply to these
                        nationals; Nepal has its own rate.
                      </PermitInfoTip>
                    )}
                  </span>
                  {row.detail && (
                    <span className="block text-[11px] leading-4 text-slate-400">
                      {row.detail}
                    </span>
                  )}
                </span>
                <span className="text-sm font-bold text-slate-900">{row.value}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-400">Yet to be added</p>
        )}

        {paymentMethod && (
          <p className="mt-2 max-w-4xl text-xs leading-5 text-slate-500">
            <span className="font-semibold text-slate-600">Payment:</span>{" "}
            {paymentMethod}
          </p>
        )}

        {metaCells.length > 0 && (
          <div className="mt-4 grid max-w-4xl grid-cols-1 overflow-hidden rounded-xl border border-slate-200 bg-white sm:grid-cols-2">
            {metaCells.map((cell, index) => {
              const lastRowStart = metaCells.length - (metaCells.length % 2 === 0 ? 2 : 1);
              const inLastRow = index >= lastRowStart;
              const fullRow = index === metaCells.length - 1 && metaCells.length % 2 === 1;
              const isLeft = index % 2 === 0;
              const classes = [
                "p-4",
                fullRow ? "sm:col-span-2" : "",
                "border-b border-slate-200 last:border-b-0",
                inLastRow ? "sm:border-b-0" : "",
                !fullRow && isLeft ? "sm:border-r sm:border-slate-200" : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <div key={cell.label} className={classes}>
                  <div className="text-[10px] font-black uppercase tracking-wide text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      {cell.label}
                      {cell.info}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{cell.value}</p>
                  {cell.note && (
                    <p className="mt-1 text-xs leading-5 text-slate-400">{cell.note}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {constraintRows.length > 0 && (
          <div className="mt-4 max-w-4xl">
            <h3 className="text-xs font-black uppercase tracking-wide text-slate-500">
              Time &amp; constraints
            </h3>
            <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="w-full border-collapse text-left text-sm">
                <tbody>
                  {constraintRows.map((row) => (
                    <tr
                      key={row.label}
                      className="border-b border-slate-200 last:border-b-0"
                    >
                      <th
                        scope="row"
                        className="w-1/2 border-r border-slate-200 px-4 py-2 align-top text-[10px] font-black uppercase tracking-wide text-slate-400 sm:w-1/3"
                      >
                        {row.label}
                      </th>
                      <td className="px-4 py-2 text-slate-600">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {nrnPolicy && (
          <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-600">
            <span className="font-semibold text-slate-800">NRN cardholders:</span>{" "}
            {nrnPolicy}
          </p>
        )}

        {seasonalRates.length > 0 && (
          <div className="mt-4 max-w-3xl">
            <h3 className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wide text-slate-500">
              Season &amp; duration rates
              <PermitInfoTip label="Season rates">
                <span className="block">
                  • <strong>Season dates:</strong> set by the permit office; verify the
                  current window before paying.
                </span>
                <span className="mt-1 block">
                  • <strong>Extra days:</strong> charged per additional day after the base
                  duration.
                </span>
              </PermitInfoTip>
            </h3>
            <div className="mt-2 space-y-4">
              {Array.from(seasonalGroups.entries()).map(([nationality, rates]) => (
                <div key={nationality}>
                  <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    {rateNationalityDisplay(nationality)}
                  </h4>
                  <div className="mt-1.5 overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="bg-slate-50">
                        <tr className="text-xs text-slate-500">
                          <th className="border-b border-slate-200 px-3 py-2 font-semibold">
                            Season
                          </th>
                          <th className="border-b border-l border-slate-200 px-3 py-2 font-semibold">
                            Base duration
                          </th>
                          <th className="border-b border-l border-slate-200 px-3 py-2 font-semibold">
                            Base fee
                          </th>
                          <th className="border-b border-l border-slate-200 px-3 py-2 font-semibold">
                            Extra day
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {rates.map((rate) => (
                          <tr
                            key={rate.id}
                            className="border-b border-slate-200 last:border-b-0"
                          >
                            <td className="px-3 py-2 font-semibold text-slate-800">
                              {rate.season}
                            </td>
                            <td className="border-l border-slate-200 px-3 py-2 text-slate-600">
                              {rate.days
                                ? `${rate.days} day${rate.days === 1 ? "" : "s"}`
                                : (rate.label ?? "—")}
                            </td>
                            <td className="border-l border-slate-200 px-3 py-2 font-semibold text-slate-900">
                              {rateAmountLabel(rate)}
                            </td>
                            <td className="border-l border-slate-200 px-3 py-2 text-slate-600">
                              {rate.extraDayAmount != null
                                ? money(rate.extraDayAmount, rate.currency)
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {permit.extensionRule?.trim() && (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-slate-900">Extension / multi-day pass</h2>
          <p className="mt-2 max-w-4xl border-l-2 border-sky-300 pl-3 text-sm leading-6 text-slate-600">
            {permit.extensionRule.trim()}
          </p>
        </section>
      )}

      {approvalChain && (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-slate-900">
            <span className="inline-flex items-center gap-1">
              Approval process
              <PermitInfoTip label="Approval process">
                <span className="block">
                  • <strong>Steps:</strong> the order can change; confirm with the issuing
                  office or your agency.
                </span>
                <span className="mt-1 block">
                  • <strong>Lead time:</strong> estimates only — apply early and leave a
                  buffer.
                </span>
              </PermitInfoTip>
            </span>
          </h2>
          {approvalChain.steps.length > 0 && (
            <ol className="mt-2 max-w-4xl space-y-1.5 text-sm text-slate-700">
              {approvalChain.steps.map((step, index) => {
                const alreadyNumbered = /^\s*\d+[.)]/.test(step);
                return (
                  <li key={`${step}-${index}`} className="flex gap-2">
                    {!alreadyNumbered && (
                      <span className="shrink-0 font-bold text-slate-500">Step {index + 1}:</span>
                    )}
                    <span>{step}</span>
                  </li>
                );
              })}
            </ol>
          )}
          {approvalChain.leadTimeDays && (
            <p className="mt-2 text-xs text-slate-500">
              Estimated lead time: {approvalChain.leadTimeDays}
            </p>
          )}
        </section>
      )}

      <section className="mt-6">
        <h2 className="text-lg font-extrabold text-slate-900">Who needs it</h2>
        {whoNeeds.length === 0 &&
        whoDoesnt.length === 0 &&
        advanceNationalities.length === 0 ? (
          <p className="mt-2 text-sm text-slate-400">Yet to be added</p>
        ) : (
          <div className="mt-2 grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-emerald-700">
                <Check className="h-4 w-4" aria-hidden />
                Needs this permit
              </h3>
              {whoNeeds.length > 0 ? (
                <ul className="mt-2 space-y-1.5 text-sm leading-6 text-slate-700">
                  {whoNeeds.map((item, index) => (
                    <li key={`${item}-${index}`} className="flex items-start gap-2">
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-400">None listed</p>
              )}
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-red-700">
                <X className="h-4 w-4" aria-hidden />
                Doesn&apos;t need this
              </h3>
              {whoDoesnt.length > 0 ? (
                <ul className="mt-2 space-y-1.5 text-sm leading-6 text-slate-700">
                  {whoDoesnt.map((item, index) => (
                    <li key={`${item}-${index}`} className="flex items-start gap-2">
                      <X className="mt-1 h-3.5 w-3.5 shrink-0 text-red-600" aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-slate-400">None listed</p>
              )}
            </div>
          </div>
        )}

        {advanceNationalities.length > 0 && (
          <div className="mt-4 max-w-4xl rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
            <p className="text-sm font-bold text-amber-800">
              Visa required in advance at a Nepal embassy or consulate
            </p>
            <p className="mt-1 text-sm leading-6 text-slate-700">
              Nationals of {advanceNationalities.join(", ")} must apply before
              travelling.
            </p>
            {advanceApplicationNote && (
              <p className="mt-1 text-xs leading-5 text-slate-600">
                {advanceApplicationNote}
              </p>
            )}
          </div>
        )}
      </section>

      <section id="where-to-get" className="mt-6 scroll-mt-28">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              <span className="inline-flex items-center gap-1">
                Where to get it
                <PermitInfoTip label="Counters & hours">
                  <span className="block">
                    • <strong>Hours:</strong> can change; confirm before you travel.
                  </span>
                  <span className="mt-1 block">
                    • <strong>Payment:</strong> methods can vary by counter.
                  </span>
                  <span className="mt-1 block">
                    • <strong>Counters:</strong> can close, move, or be replaced by an
                    agency desk.
                  </span>
                </PermitInfoTip>
              </span>
            </h2>

            {(permit.locations.length > 0 || whereToGet.length > 0) && (
              <p className="mt-1 max-w-2xl text-sm text-slate-500">{locationSubtitle}</p>
            )}

            {permit.locations.length > 0 ? (
              <div className="mt-2 grid gap-4 sm:grid-cols-2">
                {permit.locations.map((location) => (
                  <div
                    key={location.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    {location.imageSrc && (
                      <img
                        src={location.imageSrc}
                        alt={location.imageAlt ?? location.name}
                        className="aspect-video w-full object-cover"
                      />
                    )}
                    <div className="p-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {location.role && (
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                            {location.role}
                          </span>
                        )}
                        {location.arrangedBy && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            {arrangedLabel(location.arrangedBy)}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-900">{location.name}</h3>
                      {(location.hours || location.paymentNote || location.note) && (
                        <div className="mt-1.5 space-y-1 text-xs leading-5 text-slate-500">
                          {location.hours && (
                            <p>
                              <span className="font-semibold text-slate-600">Hours:</span>{" "}
                              {location.hours}
                            </p>
                          )}
                          {location.paymentNote && (
                            <p>
                              <span className="font-semibold text-slate-600">Payment:</span>{" "}
                              {location.paymentNote}
                            </p>
                          )}
                          {location.note && <p>{location.note}</p>}
                        </div>
                      )}
                      {location.mapsUrl && (
                        <a
                          href={location.mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:text-sky-800 hover:underline"
                        >
                          Open in Google Maps
                          <ExternalLink className="h-3 w-3" aria-hidden />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : whereToGet.length > 0 ? (
              <ul className="mt-2 space-y-1.5 text-sm leading-6 text-slate-700">
                {whereToGet.map((place, index) => (
                  <li key={`${place}-${index}`} className="flex items-start gap-2">
                    <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden />
                    <span>{place}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-400">Yet to be added</p>
            )}
          </div>

          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Documents needed</h2>
            {documents.length > 0 ? (
              <ul className="mt-2 space-y-1.5 text-sm leading-6 text-slate-700">
                {documents.map((document, index) => (
                  <li key={`${document}-${index}`} className="flex items-start gap-2">
                    <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden />
                    <span>{document}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-slate-400">Yet to be added</p>
            )}
          </div>
        </div>
      </section>

      {overlapNotes && (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-slate-900">Overlaps &amp; warnings</h2>
          <div className="mt-2 max-w-4xl space-y-2 text-sm leading-6 text-slate-600">
            {overlapNotes.replaces.length > 0 && (
              <p>
                <span className="font-semibold text-slate-800">Replaces:</span>{" "}
                {overlapNotes.replaces.join(", ")}
              </p>
            )}
            {overlapNotes.combineWith.length > 0 && (
              <p>
                <span className="font-semibold text-slate-800">Combine with:</span>{" "}
                {overlapNotes.combineWith.map((item, index) => {
                  const link = overlapNotes.links.find((candidate) => candidate.label === item);
                  return (
                    <span key={`${item}-${index}`}>
                      {index > 0 ? ", " : ""}
                      {link ? (
                        <Link
                          href={link.href}
                          className="font-bold text-sky-600 hover:text-sky-800 hover:underline"
                        >
                          {item}
                        </Link>
                      ) : (
                        item
                      )}
                    </span>
                  );
                })}
              </p>
            )}
            {overlapNotes.warnings.length > 0 && (
              <div>
                <p className="flex items-center gap-1.5 font-semibold text-amber-700">
                  <AlertCircle className="h-4 w-4" aria-hidden />
                  Warnings
                </p>
                <ul className="mt-1 space-y-1">
                  {overlapNotes.warnings.map((warning, index) => (
                    <li key={`${warning}-${index}`} className="flex items-start gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
                      <span>{warning}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}

      {showNotes && noteText && (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-slate-900">Good to know</h2>
          <p className="mt-2 max-w-4xl whitespace-pre-line text-sm leading-6 text-slate-600">
            {noteText}
          </p>
        </section>
      )}

      {hasRoutePreview && (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-slate-900">Along the route</h2>
          <PermitRouteGallery name={permit.name} images={landmarkImages} />
          {checkpoints.length > 0 && (
            <div className="mt-4 max-w-4xl">
              <h3 className="text-sm font-bold text-slate-800">Checkpoints</h3>
              <ul className="mt-2 space-y-1.5 text-sm leading-6 text-slate-700">
                {checkpoints.map((checkpoint, index) => (
                  <li key={`${checkpoint}-${index}`} className="flex items-start gap-2">
                    <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden />
                    <span>{checkpoint}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {(relatedPermits.length > 0 || relatedTreks.length > 0) && (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-slate-900">Connected permits &amp; treks</h2>

          <div className="mt-2 grid gap-5 sm:grid-cols-2">
            {relatedPermits.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-800">You might also need</h3>
                <ul className="mt-2 space-y-1.5 text-sm leading-6">
                  {relatedPermits.map((related) => (
                    <li key={related.href}>
                      <Link
                        href={related.href}
                        className="font-bold text-sky-600 hover:text-sky-800 hover:underline"
                      >
                        {related.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedTreks.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-800">
                  Treks &amp; places using this permit
                </h3>
                <ul className="mt-2 space-y-1.5 text-sm leading-6">
                  {relatedTreks.map((trek) => (
                    <li key={trek.href}>
                      <Link
                        href={trek.href}
                        className="font-bold text-sky-600 hover:text-sky-800 hover:underline"
                      >
                        {trek.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {relatedPermits.length > 0 && (
            <div className="mt-3">
              <h3 className="text-sm font-bold text-slate-800">You might also need</h3>
              <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {relatedPermits.map((related) => (
                  <ConnectedCard
                    key={related.cardHref}
                    href={related.cardHref}
                    name={related.name}
                    summary={related.summary}
                    imageSrc={related.imageSrc}
                  />
                ))}
              </div>
            </div>
          )}

          {relatedTreks.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-bold text-slate-800">
                Treks &amp; places using this permit
              </h3>
              <div className="mt-2 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {relatedTreks.map((trek) => (
                  <ConnectedCard
                    key={trek.cardHref}
                    href={trek.cardHref}
                    name={trek.name}
                    summary={trek.summary}
                    imageSrc={trek.imageSrc}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {faqs.length > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-extrabold text-slate-900">Frequently asked questions</h2>
          <div className="mt-2 max-w-4xl divide-y divide-slate-100">
            {faqs.map((faq, index) => (
              <details key={`${faq.q}-${index}`} className="py-2.5">
                <summary className="cursor-pointer text-sm font-bold text-slate-800">
                  {faq.q}
                </summary>
                <p className="mt-1.5 text-sm leading-6 text-slate-600">{faq.a}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      <section id="feedback" className="mt-6 scroll-mt-28">
        <h2 className="text-lg font-extrabold text-slate-900">Community update</h2>
        <p className="mt-1 text-sm text-slate-500">
          Spot an outdated fee, closed counter, or new rule?
        </p>
        <div className="mt-2 max-w-2xl">
          <PermitFeedbackForm permitSlug={permit.slug} />
        </div>
      </section>
    </div>
  );
}
