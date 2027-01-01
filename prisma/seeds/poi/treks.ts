import { PrismaClient, Prisma } from "@prisma/client";

/**
 * Seeds all 20 treks into Poi (category='trek') + their TrekDetail rows.
 *
 * ID scheme: poiId 100001–100020 (Trek block 100000–199999, §4.3)
 * Geo scheme: district-level geoId for all 20 (§4.2)
 *
 * Idempotent via upsert — safe to re-run.
 */

type TrekSeed = {
  poiId: number;
  geoId: number;
  slug: string;
  name: string;
  description: string;
  price: number;
  rating: number;
  meta: {
    durationDays: number;
    difficulty: "Easy" | "Moderate" | "Challenging" | "Strenuous";
    maxAltitudeM: number;
    bestSeason: string;
  };
  detail: {
    durationDays: number;
    difficulty: string;
    maxAltitudeM: number;
    distanceKm?: number;
    startPoint: string;
    endPoint: string;
    bestSeasons: string[];
    accommodationType?: string;
    routeSummary?: string;
    itinerary?: Array<{ day: number; title: string; description: string }>;
    requiredPermitSlugs?: string[];
  };
};

const TREKS: TrekSeed[] = [
  // ─── Solukhumbu (977103) ──────────────────────────────────────────
  {
    poiId: 100001,
    geoId: 977103,
    slug: "everest-base-camp-trek",
    name: "Everest Base Camp Trek",
    description:
      "The classic trek to the foot of the world's highest peak, through Sherpa villages, Tengboche Monastery, and the Khumbu Glacier.",
    price: 1250,
    rating: 5.0,
    meta: {
      durationDays: 14,
      difficulty: "Challenging",
      maxAltitudeM: 5545,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 14,
      difficulty: "Challenging",
      maxAltitudeM: 5545,
      distanceKm: 130,
      startPoint: "Lukla",
      endPoint: "Lukla",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Lukla → Phakding → Namche Bazaar → Tengboche → Dingboche → Lobuche → Gorak Shep → EBC → return via Pheriche.",
      requiredPermitSlugs: ["sagarmatha-national-park", "khumbu-pasang-lhamu", "e-tims-registration"],
    }
  },
  {
    poiId: 100002,
    geoId: 977103,
    slug: "everest-view-trek",
    name: "Everest View Trek",
    description:
      "A shorter, gentler Khumbu trek to the famous Hotel Everest View at Syangboche — panoramic Himalayan views without the altitude.",
    price: 650,
    rating: 4.6,
    meta: {
      durationDays: 7,
      difficulty: "Moderate",
      maxAltitudeM: 3880,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 7,
      difficulty: "Moderate",
      maxAltitudeM: 3880,
      distanceKm: 60,
      startPoint: "Lukla",
      endPoint: "Lukla",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Lukla → Phakding → Namche → Syangboche (Hotel Everest View) → Khumjung → return.",
      requiredPermitSlugs: ["sagarmatha-national-park", "khumbu-pasang-lhamu", "e-tims-registration"],
    },
  },
  {
    poiId: 100003,
    geoId: 977103,
    slug: "gokyo-lakes-trek",
    name: "Gokyo Lakes Trek",
    description:
      "Turquoise glacial lakes beneath Gokyo Ri, with options to cross Cho La into the Khumbu. Quieter than EBC, arguably more beautiful.",
    price: 1100,
    rating: 4.9,
    meta: {
      durationDays: 12,
      difficulty: "Challenging",
      maxAltitudeM: 5357,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 12,
      difficulty: "Challenging",
      maxAltitudeM: 5357,
      distanceKm: 110,
      startPoint: "Lukla",
      endPoint: "Lukla",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Lukla → Phakding → Namche → Dole → Machhermo → Gokyo → Gokyo Ri → return via Dole.",
      requiredPermitSlugs: ["sagarmatha-national-park", "khumbu-pasang-lhamu", "e-tims-registration"],
    },
  },
  {
    poiId: 100004,
    geoId: 977103,
    slug: "three-passes-trek",
    name: "Three Passes Trek",
    description:
      "The full Khumbu traverse — Cho La, Renjo La, and Kongma La — linking EBC, Gokyo, and Thame. For fit trekkers only.",
    price: 1600,
    rating: 5.0,
    meta: {
      durationDays: 18,
      difficulty: "Strenuous",
      maxAltitudeM: 5545,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 18,
      difficulty: "Strenuous",
      maxAltitudeM: 5545,
      distanceKm: 160,
      startPoint: "Lukla",
      endPoint: "Lukla",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Lukla → Namche → Thame → Renjo La → Gokyo → Cho La → Lobuche → EBC → Kongma La → Chukhung → return.",
      requiredPermitSlugs: ["sagarmatha-national-park", "khumbu-pasang-lhamu", "e-tims-registration"],
    },
  },
  {
    poiId: 100005,
    geoId: 977103,
    slug: "island-peak-trek",
    name: "Island Peak (Imja Tse) Trek",
    description:
      "A trekking peak at 6,189m — the most popular introductory Himalayan climb, via the Chukhung valley and Khumbu Glacier.",
    price: 2200,
    rating: 4.8,
    meta: {
      durationDays: 16,
      difficulty: "Strenuous",
      maxAltitudeM: 6189,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 16,
      difficulty: "Strenuous",
      maxAltitudeM: 6189,
      distanceKm: 130,
      startPoint: "Lukla",
      endPoint: "Lukla",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse + Camping",
      routeSummary:
        "Lukla → Namche → Tengboche → Dingboche → Chukhung → Island Peak Base Camp → summit → return.",
      requiredPermitSlugs: [
        "sagarmatha-national-park",
        "khumbu-pasang-lhamu",
        "e-tims-registration",
        "nma-trekking-peak",
      ],
    },
  },

  // ─── Kaski (977405) ───────────────────────────────────────────────
  {
    poiId: 100006,
    geoId: 977405,
    slug: "annapurna-circuit-trek",
    name: "Annapurna Circuit Trek",
    description:
      "The legendary circuit around the Annapurna massif, crossing Thorong La (5,416m) from Manang to Mustang.",
    price: 1150,
    rating: 4.9,
    meta: {
      durationDays: 15,
      difficulty: "Challenging",
      maxAltitudeM: 5416,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 15,
      difficulty: "Challenging",
      maxAltitudeM: 5416,
      distanceKm: 160,
      startPoint: "Besisahar",
      endPoint: "Muktinath / Jomsom",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Besisahar → Chame → Manang → Yak Kharka → Thorong La → Muktinath → Jomsom → return.",
      requiredPermitSlugs: ["annapurna-conservation-area", "e-tims-registration"],
    },
  },
  {
    poiId: 100007,
    geoId: 977405,
    slug: "annapurna-base-camp-trek",
    name: "Annapurna Base Camp Trek",
    description:
      "A classic teahouse trek to the sanctuary beneath Annapurna I, past Jhinu hot springs and Machapuchare Base Camp.",
    price: 750,
    rating: 4.8,
    meta: {
      durationDays: 11,
      difficulty: "Moderate",
      maxAltitudeM: 4130,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 11,
      difficulty: "Moderate",
      maxAltitudeM: 4130,
      distanceKm: 90,
      startPoint: "Nayapul / Jhinu",
      endPoint: "Nayapul / Jhinu",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Nayapul → Jhinu Danda → Bamboo → Deurali → MBC → ABC → return via Jhinu.",
      requiredPermitSlugs: ["annapurna-conservation-area", "e-tims-registration"],
    },
  },
  {
    poiId: 100008,
    geoId: 977405,
    slug: "poon-hill-trek",
    name: "Poon Hill Trek",
    description:
      "A short sunrise trek to Poon Hill (3,210m) with the classic panorama of Dhaulagiri, Annapurna South, and Machapuchare.",
    price: 350,
    rating: 4.7,
    meta: {
      durationDays: 4,
      difficulty: "Easy",
      maxAltitudeM: 3210,
      bestSeason: "All year",
    },
    detail: {
      durationDays: 4,
      difficulty: "Easy",
      maxAltitudeM: 3210,
      distanceKm: 45,
      startPoint: "Nayapul",
      endPoint: "Nayapul",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)", "Winter (Dec–Feb)"],
      accommodationType: "Teahouse",
      routeSummary: "Nayapul → Tikhedhunga → Ghorepani → Poon Hill sunrise → Tadapani → return.",
      requiredPermitSlugs: ["annapurna-conservation-area", "e-tims-registration"],
    },
  },
  {
    poiId: 100009,
    geoId: 977405,
    slug: "mardi-himal-trek",
    name: "Mardi Himal Trek",
    description:
      "A quieter ridge trek beneath Mardi Himal with close-up Machapuchare views. Newer route, fewer crowds.",
    price: 500,
    rating: 4.7,
    meta: {
      durationDays: 6,
      difficulty: "Moderate",
      maxAltitudeM: 4500,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 6,
      difficulty: "Moderate",
      maxAltitudeM: 4500,
      distanceKm: 50,
      startPoint: "Kande",
      endPoint: "Siding / Pokhara",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Kande → Forest Camp → Low Camp → High Camp → Mardi Himal BC → return via Siding.",
      requiredPermitSlugs: ["annapurna-conservation-area", "e-tims-registration"],
    },
  },
  {
    poiId: 100010,
    geoId: 977405,
    slug: "ghorepani-trek",
    name: "Ghorepani Trek",
    description:
      "A gentle Ghorepani–Ghandruk loop through rhododendron forests and Gurung villages — ideal for first-time trekkers.",
    price: 300,
    rating: 4.5,
    meta: {
      durationDays: 4,
      difficulty: "Easy",
      maxAltitudeM: 2860,
      bestSeason: "All year",
    },
    detail: {
      durationDays: 4,
      difficulty: "Easy",
      maxAltitudeM: 2860,
      distanceKm: 40,
      startPoint: "Nayapul",
      endPoint: "Nayapul",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)", "Winter (Dec–Feb)"],
      accommodationType: "Teahouse",
      routeSummary: "Nayapul → Ulleri → Ghorepani → Poon Hill → Ghandruk → return.",
      requiredPermitSlugs: ["annapurna-conservation-area", "e-tims-registration"],
    },
  },

  // ─── Mustang (977412) ─────────────────────────────────────────────
  {
    poiId: 100011,
    geoId: 977412,
    slug: "upper-mustang-trek",
    name: "Upper Mustang Trek",
    description:
      "The walled city of Lo Manthang, Tibetan plateau landscapes, and sky caves — a restricted-area trek into the former Kingdom of Mustang.",
    price: 1900,
    rating: 4.9,
    meta: {
      durationDays: 14,
      difficulty: "Moderate",
      maxAltitudeM: 4200,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 14,
      difficulty: "Moderate",
      maxAltitudeM: 4200,
      distanceKm: 120,
      startPoint: "Jomsom",
      endPoint: "Jomsom",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Jomsom → Kagbeni → Chele → Syangboche → Ghami → Lo Manthang → return via same route.",
      requiredPermitSlugs: ["upper-mustang", "annapurna-conservation-area", "e-tims-registration"],
    },
  },

  // ─── Manang (977413) ──────────────────────────────────────────────
  {
    poiId: 100012,
    geoId: 977413,
    slug: "nar-phu-trek",
    name: "Nar Phu Trek",
    description:
      "A restricted-area valley trek between Manang and the Annapurna Circuit, into traditional Tibetan-Buddhist villages closed for decades.",
    price: 1450,
    rating: 4.8,
    meta: {
      durationDays: 12,
      difficulty: "Challenging",
      maxAltitudeM: 5320,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 12,
      difficulty: "Challenging",
      maxAltitudeM: 5320,
      distanceKm: 90,
      startPoint: "Koto",
      endPoint: "Jomsom / Besisahar",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Koto → Meta → Phu → Nar → Kang La → Ngawal → Manang → return via Besisahar.",
      requiredPermitSlugs: ["nar-phu-valley", "annapurna-conservation-area", "e-tims-registration"],
    },
  },
  {
    poiId: 100013,
    geoId: 977413,
    slug: "tilicho-lake-trek",
    name: "Tilicho Lake Trek",
    description:
      "A side trek from the Annapurna Circuit to one of the world's highest lakes (4,919m), with a dramatic scree trail and views of Tilicho Peak.",
    price: 900,
    rating: 4.7,
    meta: {
      durationDays: 10,
      difficulty: "Challenging",
      maxAltitudeM: 4919,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 10,
      difficulty: "Challenging",
      maxAltitudeM: 4919,
      distanceKm: 80,
      startPoint: "Besisahar",
      endPoint: "Jomsom / Besisahar",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Besisahar → Chame → Manang → Khangsar → Tilicho Base Camp → Tilicho Lake → return.",
      requiredPermitSlugs: ["annapurna-conservation-area", "e-tims-registration"],
    },
  },

  // ─── Rasuwa (977309) ──────────────────────────────────────────────
  {
    poiId: 100014,
    geoId: 977309,
    slug: "langtang-valley-trek",
    name: "Langtang Valley Trek",
    description:
      "Close-to-Kathmandu trek through Tamang villages to Kyanjin Gompa, with Langtang Lirung dominating the skyline.",
    price: 800,
    rating: 4.7,
    meta: {
      durationDays: 9,
      difficulty: "Moderate",
      maxAltitudeM: 4984,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 9,
      difficulty: "Moderate",
      maxAltitudeM: 4984,
      distanceKm: 80,
      startPoint: "Syabrubesi",
      endPoint: "Syabrubesi",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Syabrubesi → Lama Hotel → Langtang Village → Kyanjin Gompa → Kyanjin Ri → return.",
      requiredPermitSlugs: ["langtang-national-park", "e-tims-registration"],
    },
  },
  {
    poiId: 100015,
    geoId: 977309,
    slug: "gosainkunda-trek",
    name: "Gosainkunda Trek",
    description:
      "A pilgrimage trek to the sacred alpine lakes of Gosainkunda (4,380m), with a popular crossing of Lauribina La.",
    price: 600,
    rating: 4.6,
    meta: {
      durationDays: 7,
      difficulty: "Moderate",
      maxAltitudeM: 4380,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 7,
      difficulty: "Moderate",
      maxAltitudeM: 4380,
      distanceKm: 60,
      startPoint: "Dhunche",
      endPoint: "Sundarijal / Dhunche",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Dhunche → Sing Gompa → Laurebina → Gosainkunda → cross Lauribina La → return or descend to Sundarijal.",
      requiredPermitSlugs: ["langtang-national-park", "e-tims-registration"],
    },
  },
  {
    poiId: 100016,
    geoId: 977309,
    slug: "helambu-trek",
    name: "Helambu Trek",
    description:
      "A low-altitude circuit through Sherpa and Tamang villages north of Kathmandu — ideal for winter and shorter trips.",
    price: 450,
    rating: 4.4,
    meta: {
      durationDays: 6,
      difficulty: "Easy",
      maxAltitudeM: 3650,
      bestSeason: "All year",
    },
    detail: {
      durationDays: 6,
      difficulty: "Easy",
      maxAltitudeM: 3650,
      distanceKm: 55,
      startPoint: "Sundarijal",
      endPoint: "Melamchi / Sermathang",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)", "Winter (Dec–Feb)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Sundarijal → Chisapani → Kutumsang → Tharepati → Tarkeghyang → Sermathang → Melamchi.",
      requiredPermitSlugs: ["langtang-national-park", "e-tims-registration"],
    },
  },

  // ─── Gorkha (977414) ──────────────────────────────────────────────
  {
    poiId: 100017,
    geoId: 977414,
    slug: "manaslu-circuit-trek",
    name: "Manaslu Circuit Trek",
    description:
      "A restricted-area circuit around Manaslu (8,163m), crossing Larkya La (5,160m) through remote Tibetan-Buddhist villages.",
    price: 1500,
    rating: 4.9,
    meta: {
      durationDays: 14,
      difficulty: "Challenging",
      maxAltitudeM: 5160,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 14,
      difficulty: "Challenging",
      maxAltitudeM: 5160,
      distanceKm: 180,
      startPoint: "Soti Khola",
      endPoint: "Dharapani / Besisahar",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Soti Khola → Jagat → Deng → Namrung → Samagaun → Samdo → Larkya La → Dharapani.",
      requiredPermitSlugs: ["manaslu", "e-tims-registration", "annapurna-conservation-area"],
    },
  },
  {
    poiId: 100018,
    geoId: 977414,
    slug: "tsum-valley-trek",
    name: "Tsum Valley Trek",
    description:
      "A side valley off the Manaslu Circuit — the 'hidden valley' of Tsum, with ancient monasteries and no road access.",
    price: 1300,
    rating: 4.8,
    meta: {
      durationDays: 12,
      difficulty: "Challenging",
      maxAltitudeM: 3700,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 12,
      difficulty: "Challenging",
      maxAltitudeM: 3700,
      distanceKm: 110,
      startPoint: "Soti Khola",
      endPoint: "Soti Khola / Dharapani",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse",
      routeSummary:
        "Soti Khola → Machha Khola → Jagat → Lokpa → Chumling → Chhokangparo → Mu Gompa → return.",
      requiredPermitSlugs: ["tsum-valley", "manaslu", "e-tims-registration"],
    },
  },

  // ─── Taplejung (977113) ───────────────────────────────────────────
  {
    poiId: 100019,
    geoId: 977113,
    slug: "kanchenjunga-base-camp-trek",
    name: "Kanchenjunga Base Camp Trek",
    description:
      "A remote far-eastern trek to both Kanchenjunga base camps — North and South — around the world's third-highest mountain.",
    price: 2400,
    rating: 4.9,
    meta: {
      durationDays: 21,
      difficulty: "Strenuous",
      maxAltitudeM: 5143,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 21,
      difficulty: "Strenuous",
      maxAltitudeM: 5143,
      distanceKm: 220,
      startPoint: "Taplejung / Suketar",
      endPoint: "Taplejung / Suketar",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse + Camping",
      routeSummary:
        "Suketar → Mitlung → Chirwa → Amjilosa → Ghunsa → Kanchenjunga North BC → Sele Le → Kanchenjunga South BC → return.",
      requiredPermitSlugs: ["kanchenjunga", "kanchenjunga-conservation-area", "e-tims-registration"],
    },
  },

  // ─── Sankhuwasabha (977102) ───────────────────────────────────────
  {
    poiId: 100020,
    geoId: 977102,
    slug: "kanchenjunga-trek",
    name: "Kanchenjunga Trek",
    description:
      "The broader Kanchenjunga conservation-area trek, with side valleys and Sherpa/ Rai villages below the massif.",
    price: 2000,
    rating: 4.8,
    meta: {
      durationDays: 18,
      difficulty: "Strenuous",
      maxAltitudeM: 4900,
      bestSeason: "Spring · Autumn",
    },
    detail: {
      durationDays: 18,
      difficulty: "Strenuous",
      maxAltitudeM: 4900,
      distanceKm: 180,
      startPoint: "Suketar",
      endPoint: "Suketar / Basantapur",
      bestSeasons: ["Spring (Mar–May)", "Autumn (Sep–Nov)"],
      accommodationType: "Teahouse + Camping",
      routeSummary:
        "Suketar → Taplejung → Kanchenjunga Conservation Area loop → return via Basantapur.",
      requiredPermitSlugs: ["kanchenjunga", "kanchenjunga-conservation-area", "e-tims-registration"],
    },
  },
];

/**
 * Region slug per trek poiId (used by the Permits by trek grouping and the
 * trek listing). Values are the canonical slugs from lib/regions.ts; display
 * names/subtitles live there. Kept out of the per-trek blocks so a re-seed
 * stays additive.
 */
const TREK_REGION_BY_POI: Record<number, string> = {
  100001: "everest",
  100002: "everest",
  100003: "everest",
  100004: "everest",
  100005: "everest",
  100006: "annapurna",
  100007: "annapurna",
  100008: "annapurna",
  100009: "annapurna",
  100010: "annapurna",
  100011: "mustang",
  100012: "annapurna",
  100013: "annapurna",
  100014: "langtang",
  100015: "langtang",
  100016: "langtang",
  100017: "manaslu",
  100018: "manaslu",
  100019: "eastern-himalayas",
  100020: "eastern-himalayas",
};

export async function seedTreks(prisma: PrismaClient) {
  console.log(`\n🥾 Seeding ${TREKS.length} treks + TrekDetail rows...`);

  // Validate every requiredPermitSlugs entry resolves to a real Permit
  const allSlugs = new Set(TREKS.flatMap((t) => t.detail.requiredPermitSlugs ?? []));
  const existing = await prisma.permit.findMany({
    where: { slug: { in: Array.from(allSlugs) }, type: "permit" },
    select: { slug: true },
  });
  const existingSet = new Set(existing.map((p) => p.slug));
  const missing = Array.from(allSlugs).filter((s) => !existingSet.has(s));
  if (missing.length > 0) {
    throw new Error(
      `Unknown permit slugs in trek seeds:\n  ${missing.join("\n  ")}\nFix these before re-running.`
    );
  }

  await prisma.$transaction(async (tx) => {
    for (const trek of TREKS) {
      // 1. Upsert Poi
      const poi = await tx.poi.upsert({
        where: { poiId: trek.poiId },
        update: {
          geoId: trek.geoId,
          category: "trek",
          name: trek.name,
          slug: trek.slug,
          description: trek.description,
          price: trek.price,
          rating: trek.rating,
          meta: trek.meta,
        },
        create: {
          poiId: trek.poiId,
          geoId: trek.geoId,
          category: "trek",
          name: trek.name,
          slug: trek.slug,
          description: trek.description,
          price: trek.price,
          rating: trek.rating,
          meta: trek.meta,
        },
      });

      // 2. Upsert TrekDetail (1:1, unique on poiId)
      await tx.trekDetail.upsert({
        where: { poiId: poi.poiId },
        update: {
          durationDays: trek.detail.durationDays,
          difficulty: trek.detail.difficulty,
          maxAltitudeM: trek.detail.maxAltitudeM,
          region: TREK_REGION_BY_POI[trek.poiId] ?? null,
          distanceKm: trek.detail.distanceKm ?? null,
          startPoint: trek.detail.startPoint,
          endPoint: trek.detail.endPoint,
          bestSeasons: trek.detail.bestSeasons,
          accommodationType: trek.detail.accommodationType ?? null,
          routeSummary: trek.detail.routeSummary ?? null,
          itinerary: trek.detail.itinerary ?? Prisma.JsonNull,
          requiredPermitSlugs: trek.detail.requiredPermitSlugs ?? Prisma.JsonNull,
        },
        create: {
          poiId: poi.poiId,
          durationDays: trek.detail.durationDays,
          difficulty: trek.detail.difficulty,
          maxAltitudeM: trek.detail.maxAltitudeM,
          region: TREK_REGION_BY_POI[trek.poiId] ?? null,
          distanceKm: trek.detail.distanceKm ?? null,
          startPoint: trek.detail.startPoint,
          endPoint: trek.detail.endPoint,
          bestSeasons: trek.detail.bestSeasons,
          accommodationType: trek.detail.accommodationType ?? null,
          routeSummary: trek.detail.routeSummary ?? null,
          itinerary: trek.detail.itinerary ?? Prisma.JsonNull,
          requiredPermitSlugs: trek.detail.requiredPermitSlugs ?? Prisma.JsonNull,
        },
      });
    }
  }, { timeout: 30000 });

  console.log(`✅ Seeded ${TREKS.length} treks.`);
}