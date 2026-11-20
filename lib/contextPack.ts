import { prisma } from "@/lib/prisma";

/**
 * Reference data injected per conversation.
 *
 * The prompt teaches the model how Nepal works; the numbers come from here —
 * the same Permit rows the Permits page renders. Only the permits relevant to
 * the region being discussed are included, so the payload stays small.
 */

export type ReferenceInput = {
  /** Everything the user has said, to detect the region */
  text: string;
  destination?: string | null;
};

const REGION_PERMITS: { match: string[]; names: string[] }[] = [
  { match: ["everest", "khumbu", "lukla", "namche", "ebc", "gokyo", "thame", "chola"], names: ["TIMS", "Sagarmatha"] },
  { match: ["annapurna", "abc", "poon", "ghorepani", "mardi", "tilicho", "thorong"], names: ["Annapurna Conservation", "TIMS"] },
  { match: ["langtang", "helambu", "gosainkunda", "gosaikunda"], names: ["Langtang", "TIMS"] },
  { match: ["manaslu", "tsum"], names: ["Manaslu", "TIMS"] },
  { match: ["mustang", "muktinath", "jomsom"], names: ["Mustang", "Annapurna Conservation"] },
  { match: ["kanchenjunga"], names: ["Kanchenjunga", "TIMS"] },
  { match: ["chitwan", "sauraha", "bardia"], names: ["Chitwan", "Bardia"] },
  { match: ["sagarmatha", "khumbu"], names: ["Sagarmatha"] },
];

const TRANSPORT_LEGS: { match: string[]; label: string }[] = [
  { match: ["pokhara", "annapurna", "poon", "ghorepani", "mardi", "abc"], label: "Kathmandu–Pokhara: tourist bus 6–7 h · private car 5–6 h · flight 25 min" },
  { match: ["chitwan", "sauraha", "bardia"], label: "Kathmandu–Chitwan/Sauraha: tourist bus 5–6 h · private car 4–5 h" },
  { match: ["lukla", "everest", "khumbu", "ebc"], label: "Kathmandu–Lukla: morning STOL flight ~35 min (weather dependent) · long jeep ride as backup" },
  { match: ["langtang", "helambu", "syabrubesi", "sundarijal"], label: "Kathmandu–Syabrubesi (Langtang): jeep 7–8 h · Kathmandu–Sundarijal (Helambu): 1 h drive" },
  { match: ["mustang", "jomsom"], label: "Pokhara–Jomsom: flight ~20 min or jeep 6–7 h" },
  { match: ["kanchenjunga", "taplejung"], label: "Kathmandu–Bhadrapur: flight ~1 h, then jeep to Taplejung 6–8 h" },
];

function matches(hay: string, needles: string[]): boolean {
  return needles.some((n) => hay.includes(n));
}

/** Returns a compact block of authoritative facts, or "" when nothing applies. */
export async function buildReferencePack(input: ReferenceInput): Promise<string> {
  const hay = `${input.text} ${input.destination ?? ""}`.toLowerCase();

  const permitNames = REGION_PERMITS.find((r) => matches(hay, r.match))?.names ?? [];
  const legs = TRANSPORT_LEGS.filter((t) => matches(hay, t.match)).map((t) => t.label);

  let permitLines: string[] = [];
  if (permitNames.length > 0) {
    try {
      const rows = await prisma.permit.findMany({
        where: { OR: permitNames.flatMap((n) => [{ name: { contains: n } }]) },
        take: 6,
        select: { name: true, validity: true, costDetails: true },
      });

      permitLines = rows.map((r) => {
        const costs = Array.isArray(r.costDetails)
          ? (r.costDetails as any[])
              .map((c) => `${c?.label ?? ""} ${c?.value ?? ""}`.trim())
              .filter(Boolean)
              .join(", ")
          : "";
        return `- ${r.name}${costs ? ` — ${costs}` : ""}${r.validity ? ` (${r.validity})` : ""}`;
      });
    } catch {
      permitLines = [];
    }
  }

  if (permitLines.length === 0 && legs.length === 0) return "";

  return [
    permitLines.length ? `Permits for this region:\n${permitLines.join("\n")}` : "",
    legs.length ? `Typical transport:\n${legs.map((l) => `- ${l}`).join("\n")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
