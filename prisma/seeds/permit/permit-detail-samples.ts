import { Prisma, PrismaClient } from "@prisma/client";

type Arrangement = "self_apply" | "agency_only" | "either";

type SeedRate = {
  nationality: string;
  label?: string | null;
  season?: string | null;
  days?: number | null;
  amount?: number | null;
  extraDayAmount?: number | null;
  currency?: string | null;
  unit?: string | null;
  vatNote?: string | null;
  note?: string | null;
};

type SeedLocation = {
  name: string;
  role?: string;
  arrangedBy?: Arrangement;
  imageUrl?: string | null;
  mapsUrl?: string | null;
  hours?: string | null;
  paymentNote?: string | null;
  note?: string | null;
};

type SeedSample = {
  categorySlug: string;
  subcategorySlug: string;
  slug: string;
  name: string;
  summary: string;
  arrangedBy: Arrangement;
  whoSummary: string;
  quickCost: string;
  validity: string;
  baseFees: { foreign: string; saarc: string; nepali: string; vatNote?: string };
  costDetails?: Array<{ label: string; value: string }>;
  locationMode?: "any_one" | "in_sequence" | "region_dependent" | "agency_only";
  durationType?: "flat_entry" | "per_day" | "per_week" | "fixed_window" | "custom";
  baseDurationDays?: number;
  maxDurationDays?: number;
  reentryRule?: string;
  paymentMethod?: string;
  advanceNoticeDays?: string;
  advanceNationalities?: string[];
  advanceApplicationNote?: string;
  rates: SeedRate[];
  childRule?: string;
  nrnRule?: string;
  extensionRule?: string;
  groupRule?: { minPeople: number; guideRequired: boolean; note?: string };
  guideRatio?: string;
  garbageDeposit?: string;
  approvalChain?: { steps: string[]; leadTimeDays: string };
  overlapNotes?: {
    replaces?: string[];
    combineWith?: string[];
    warnings?: string[];
    links?: Array<{ label: string; href: string }>;
  };
  eligibility: { needsIt: string[]; doesNotNeedIt: string[] };
  documents: string[];
  locations: SeedLocation[];
  documentImage: { src: string; caption: string };
  landmarkImage: { src: string; caption: string };
  relatedSlugs: string[];
  relatedTrekSlugs: string[];
  requirements: { foreigner: boolean; saarc: boolean; nepali: boolean };
  displayOrder?: number;
};

const samples: SeedSample[] = [
  {
    categorySlug: "entry",
    subcategorySlug: "tourist-visa",
    slug: "tourist-visa",
    name: "Nepal Tourist Visa on Arrival",
    summary:
      "Multiple-entry tourist visa issued on arrival at Tribhuvan International Airport and designated land borders.",
    arrangedBy: "self_apply",
    whoSummary: "All foreign nationals except Indian citizens",
    quickCost: "USD 30 – 125",
    validity: "Duration of visa (15/30/90 days)",
    locationMode: "any_one",
    durationType: "fixed_window",
    maxDurationDays: 150,
    reentryRule: "Multiple entry",
    paymentMethod: "Cash USD at airport/land borders; card for online e-Visa",
    advanceNationalities: [
      "Nigeria",
      "Ghana",
      "Zimbabwe",
      "Eswatini (Swaziland)",
      "Cameroon",
      "Somalia",
      "Liberia",
      "Ethiopia",
      "Iraq",
      "Palestine",
      "Afghanistan",
      "Syria",
    ],
    advanceApplicationNote:
      "Refugees with travel documents must also apply in advance. Apply at a Nepal embassy or consulate before travelling.",
    baseFees: {
      foreign: "USD 30 (15d) · USD 50 (30d) · USD 125 (90d)",
      saarc: "Free (first 30 days/year, excl. Afghanistan)",
      nepali: "Not required",
      vatNote: "No VAT on government visa fees.",
    },
    rates: [
      { nationality: "foreigner", label: "15 days", amount: 30, currency: "USD", unit: "per person", vatNote: "No VAT on government visa fees." },
      { nationality: "foreigner", label: "30 days", amount: 50, currency: "USD", unit: "per person", vatNote: "No VAT on government visa fees." },
      { nationality: "foreigner", label: "90 days", amount: 125, currency: "USD", unit: "per person", vatNote: "No VAT on government visa fees." },
      { nationality: "saarc", label: "First 30 days/year", amount: 0, currency: "USD", unit: "per person", vatNote: "No VAT on government visa fees.", note: "First-time SAARC visitors: one free 30-day visa per calendar year. Excludes Afghanistan." },
      { nationality: "nepali", label: "Not required", amount: 0, currency: "USD", unit: "per person", vatNote: "No VAT on government visa fees.", note: "Nepali citizens do not need a tourist visa." },
    ],
    childRule:
      "Free for children under 10 years old (except US citizens). Visa sticker still required.",
    nrnRule:
      "Holders of an NRN ID Card are eligible for long-term/gratis visa arrangements.",
    extensionRule:
      "Extensions at the Department of Immigration (Kathmandu) or Pokhara Immigration Office: USD 45 for the first 15 days, then USD 3 per additional day. Maximum stay 150 days per calendar year.",
    eligibility: {
      needsIt: [
        "International passport holders entering Nepal for tourism or trekking",
        "Chinese and HKSAR passport holders (visa required, issued gratis/free)",
        "First-time SAARC visitors (one free 30-day visa per calendar year; excludes Afghanistan)",
      ],
      doesNotNeedIt: [
        "Nepali citizens",
        "Indian citizens — no visa required (carry a valid passport or Voter ID when flying)",
      ],
    },
    documents: [
      "Original passport (6+ months validity, at least 3 blank pages)",
      "Online pre-arrival visa submission slip (optional, speeds up airport kiosks)",
      "Printed e-Visa approval (if applying online)",
      "Crisp USD cash at airport/land borders, or a card for the online e-Visa",
    ],
    locations: [
      {
        name: "Tribhuvan International Airport (TIA) Immigration",
        role: "On arrival",
        arrangedBy: "self_apply",
        imageUrl: "/images/permits/tia-immigration-placeholder.jpg",
        mapsUrl: "https://maps.google.com/?q=Tribhuvan+International+Airport+Kathmandu",
        hours: "24/7 (flight arrival times)",
        paymentNote: "Cash USD (cards may be unreliable)",
        note: "Visa on arrival counter; pay in cash USD.",
      },
      {
        name: "Land border immigration offices",
        role: "Land border",
        arrangedBy: "self_apply",
        imageUrl: "/images/permits/land-border-placeholder.jpg",
        mapsUrl: "https://maps.google.com/?q=Nepal+land+border+immigration",
        hours: "Daily; confirm border-specific hours",
        paymentNote: "Cash USD",
        note: "Visa on arrival at designated land borders; confirm the border accepts third-country nationals before travelling.",
      },
      {
        name: "Online e-Visa portal",
        role: "Online",
        arrangedBy: "self_apply",
        imageUrl: "/images/permits/online-evisa-placeholder.jpg",
        mapsUrl: null,
        hours: "24/7 portal",
        paymentNote: "Card payment",
        note: "Launched 17 August 2026. Apply online, pay by card, and print the approval before travel.",
      },
    ],
    documentImage: {
      src: "/images/permits/nepal-visa-sticker-placeholder.jpg",
      caption: "Sample Nepal tourist visa sticker—verify the entry date stamp and granted days.",
    },
    landmarkImage: {
      src: "/images/landmarks/kathmandu-airport-placeholder.jpg",
      caption: "Arrival hall in Kathmandu.",
    },
    relatedSlugs: ["sagarmatha-national-park"],
    relatedTrekSlugs: ["everest-base-camp-trek"],
    requirements: { foreigner: true, saarc: true, nepali: false },
  },
  {
    categorySlug: "trekking",
    subcategorySlug: "protected-area",
    slug: "sagarmatha-national-park",
    name: "Sagarmatha National Park Permit",
    locationMode: "any_one",
    summary:
      "Mandatory conservation entry permit for Everest Base Camp, Gokyo Lakes, and Three Passes routes.",
    arrangedBy: "self_apply",
    whoSummary: "All trekkers entering Sagarmatha National Park",
    quickCost: "NPR 100 – 3,000",
    validity: "Single entry, duration of trek",
    durationType: "flat_entry",
    reentryRule: "Single entry — exit & re-enter past the Monjo gate requires a new permit",
    paymentMethod: "Cash NPR only",
    baseFees: {
      foreign: "NPR 3,000 (+13% VAT = NPR 3,390)",
      saarc: "NPR 1,500",
      nepali: "NPR 100",
      vatNote: "Total is NPR 3,000–3,390 depending on whether 13% VAT is included at the counter.",
    },
    rates: [
      { nationality: "foreigner", label: "Per permit", amount: 3000, currency: "NPR", unit: "per person", vatNote: "Total is NPR 3,000–3,390 depending on whether 13% VAT is included at the counter." },
      { nationality: "saarc", label: "Per permit", amount: 1500, currency: "NPR", unit: "per person", vatNote: "Total is NPR 3,000–3,390 depending on whether 13% VAT is included at the counter." },
      { nationality: "nepali", label: "Per permit", amount: 100, currency: "NPR", unit: "per person", vatNote: "Total is NPR 3,000–3,390 depending on whether 13% VAT is included at the counter." },
    ],
    childRule: "Free for children under 10 years old.",
    groupRule: {
      minPeople: 1,
      guideRequired: false,
      note: "Khumbu region uses its own local municipality rules; guide is strongly recommended for altitude safety.",
    },
    overlapNotes: {
      replaces: ["E-TIMS Registration (not required in the Everest/Khumbu region)"],
      combineWith: ["Khumbu Pasang Lhamu Rural Municipality Fee (NPR 3,000)"],
      warnings: [
        "Budget NPR 3,390 for the park fee in case 13% VAT is charged on top of NPR 3,000.",
        "If walking in from Jiri/Salleri instead of flying to Lukla, you also need Gaurishankar Conservation Area Permit (GCAP).",
      ],
    },
    eligibility: {
      needsIt: [
        "All foreign, SAARC, and Nepali trekkers crossing Monjo into Sagarmatha National Park",
        "Trekkers heading to EBC, Gokyo, Island Peak, or the Three Passes",
      ],
      doesNotNeedIt: [
        "Children under 10 years old",
        "Travelers staying strictly in Lukla or Phakding without crossing the Monjo park gate",
      ],
    },
    documents: [
      "Original passport (valid 6+ months)",
      "Valid Nepal tourist visa copy",
      "Nepali Rupee (NPR) cash",
    ],
    locations: [
      {
        name: "Monjo Checkpoint (Park Entrance Gate)",
        role: "On the trail",
        arrangedBy: "self_apply",
        imageUrl: "/images/permits/monjo-gate-placeholder.jpg",
        mapsUrl: "https://maps.google.com/?q=Monjo+Checkpoint+Everest",
        hours: "7:00 AM – 5:00 PM daily",
        paymentNote: "Cash NPR only",
        note: "Most trekkers buy it right here. If you already bought it in Kathmandu, you just get stamped here.",
      },
      {
        name: "Nepal Tourism Board (NTB), Bhrikutimandap",
        role: "Optional · In advance",
        arrangedBy: "self_apply",
        imageUrl: "/images/permits/ntb-kathmandu-placeholder.jpg",
        mapsUrl: "https://maps.google.com/?q=Nepal+Tourism+Board+Kathmandu",
        hours: "Sun–Fri, 9:00 AM – 4:00 PM",
        paymentNote: "Cash NPR only",
        note: "Pre-purchase in Kathmandu (cash NPR) if you want to skip the Monjo counter.",
      },
    ],
    documentImage: {
      src: "/images/permits/sagarmatha-sample.jpg",
      caption: "Sample Sagarmatha National Park permit—verify the VAT breakdown and authorized stamp.",
    },
    landmarkImage: {
      src: "/images/landmarks/sagarmatha-gate-placeholder.jpg",
      caption: "Entrance arch to Sagarmatha National Park.",
    },
    relatedSlugs: ["khumbu-pasang-lhamu"],
    relatedTrekSlugs: ["everest-base-camp-trek", "gokyo-lakes-trek"],
    requirements: { foreigner: true, saarc: true, nepali: true },
  },
  {
    categorySlug: "trekking",
    subcategorySlug: "restricted-area",
    slug: "manaslu",
    name: "Manaslu Restricted Area Permit (RAP)",
    summary:
      "Seasonal restricted-zone permit required between Jagat and Dharapani on the Manaslu Circuit.",
    arrangedBy: "agency_only",
    whoSummary: "All foreign and SAARC trekkers entering the Manaslu restricted zone",
    quickCost: "USD 75 – 100 / week",
    validity: "Per-week",
    locationMode: "agency_only",
    durationType: "per_week",
    baseDurationDays: 7,
    paymentMethod: "USD cash via registered agency",
    baseFees: {
      foreign: "USD 75 – 100 / first 7 days",
      saarc: "USD 75 – 100 / first 7 days (same as Foreign)",
      nepali: "Not required",
      vatNote: "Priced in USD; government fee has no SAARC discount.",
    },
    rates: [
      { nationality: "foreigner", season: "Autumn Peak (Sep – Nov)", days: 7, amount: 100, extraDayAmount: 15, currency: "USD", unit: "per person", vatNote: "Priced in USD; no SAARC discount." },
      { nationality: "foreigner", season: "Off-Season (Dec – Aug)", days: 7, amount: 75, extraDayAmount: 10, currency: "USD", unit: "per person", vatNote: "Priced in USD; no SAARC discount." },
      { nationality: "saarc", season: "Autumn Peak (Sep – Nov)", days: 7, amount: 100, extraDayAmount: 15, currency: "USD", unit: "per person", vatNote: "Priced in USD; no SAARC discount." },
      { nationality: "saarc", season: "Off-Season (Dec – Aug)", days: 7, amount: 75, extraDayAmount: 10, currency: "USD", unit: "per person", vatNote: "Priced in USD; no SAARC discount." },
      { nationality: "nepali", label: "Not required", amount: 0, currency: "USD", unit: "per person", note: "Nepali citizens do not need a restricted area permit." },
    ],
    groupRule: {
      minPeople: 1,
      guideRequired: true,
      note: "As of March 22, 2026, solo trekkers can obtain the Manaslu RAP (the old 2-person minimum was removed), but a licensed guide via a registered agency is still mandatory.",
    },
    overlapNotes: {
      replaces: ["E-TIMS Registration (not required inside the restricted zone)"],
      combineWith: [
        "Manaslu Conservation Area Permit (MCAP – NPR 3,000)",
        "Annapurna Conservation Area Permit (ACAP – NPR 3,000, exiting via Dharapani)",
      ],
      warnings: [
        "Adding Tsum Valley requires a separate Tsum Valley RAP.",
        "Buying MCAP/ACAP at trail checkpoints instead of Kathmandu/Pokhara incurs a double-fee penalty.",
      ],
    },
    eligibility: {
      needsIt: [
        "All non-Nepali trekkers entering wards 1–4 of Chumnubri Rural Municipality (Jagat to Dharapani)",
      ],
      doesNotNeedIt: ["Nepali citizens"],
    },
    documents: [
      "Scanned copy of passport (6+ months validity)",
      "Valid Nepal tourist visa",
      "Digital passport photo for online RAP upload (+ printed photos for MCAP/ACAP)",
      "Agency booking & licensed guide assignment",
    ],
    locations: [
      {
        name: "Department of Immigration, Kathmandu (Agency Desk)",
        role: "Agency desk",
        arrangedBy: "agency_only",
        imageUrl: "/images/permits/doi-kathmandu-placeholder.jpg",
        mapsUrl: "https://maps.google.com/?q=Department+of+Immigration+Kalikasthan+Kathmandu",
        hours: "Sun–Fri, 10:00 AM – 3:00 PM",
        paymentNote: "USD cash (paid via your agency)",
        note: "You cannot apply in person—your registered trekking agency submits this online and collects the permit.",
      },
    ],
    documentImage: {
      src: "/images/permits/manaslu-rap-placeholder.jpg",
      caption: "Sample Restricted Area Permit listing approved entry/exit dates and guide details.",
    },
    landmarkImage: {
      src: "/images/landmarks/manaslu-larkya-la-placeholder.jpg",
      caption: "Manaslu Circuit trail.",
    },
    relatedSlugs: ["manaslu-conservation-area", "annapurna-conservation-area"],
    relatedTrekSlugs: ["manaslu-circuit-trek"],
    requirements: { foreigner: true, saarc: true, nepali: false },
  },
  {
    categorySlug: "climbing",
    subcategorySlug: "trekking-peaks",
    slug: "island-peak-climbing-permit",
    name: "Island Peak (Imja Tse) Climbing Permit",
    summary:
      "Seasonal mountaineering royalty permit issued by the Nepal Mountaineering Association (NMA) for Island Peak (6,189 m).",
    arrangedBy: "agency_only",
    whoSummary: "All climbers attempting the summit of Island Peak (Imja Tse)",
    quickCost: "USD 175 – 350 (seasonal)",
    validity: "30 days per season",
    locationMode: "agency_only",
    durationType: "fixed_window",
    baseDurationDays: 30,
    paymentMethod: "USD via NMA-registered agency",
    baseFees: {
      foreign: "USD 175 – 350 (seasonal)",
      saarc: "USD 175 – 350 (same as Foreign)",
      nepali: "Check NMA domestic rate",
      vatNote: "Official NMA climbing royalty in USD.",
    },
    rates: [
      { nationality: "foreigner", season: "Spring (Mar – May)", days: 30, amount: 350, currency: "USD", unit: "per person", vatNote: "Official NMA climbing royalty in USD." },
      { nationality: "foreigner", season: "Autumn (Sep – Nov)", days: 30, amount: 175, currency: "USD", unit: "per person", vatNote: "Official NMA climbing royalty in USD." },
      { nationality: "foreigner", season: "Winter / Summer (Dec – Feb, Jun – Aug)", days: 30, amount: 175, currency: "USD", unit: "per person", vatNote: "Official NMA climbing royalty in USD." },
      { nationality: "saarc", season: "Spring (Mar – May)", days: 30, amount: 350, currency: "USD", unit: "per person", vatNote: "Official NMA climbing royalty in USD." },
      { nationality: "saarc", season: "Autumn (Sep – Nov)", days: 30, amount: 175, currency: "USD", unit: "per person", vatNote: "Official NMA climbing royalty in USD." },
      { nationality: "saarc", season: "Winter / Summer (Dec – Feb, Jun – Aug)", days: 30, amount: 175, currency: "USD", unit: "per person", vatNote: "Official NMA climbing royalty in USD." },
      { nationality: "nepali", label: "Check NMA domestic rate", amount: null, currency: "USD", unit: "per person", note: "Domestic climber rate is confirmed by NMA." },
    ],
    groupRule: {
      minPeople: 1,
      guideRequired: true,
      note: "Must be issued through an NMA-registered trekking/climbing agency with a certified climbing guide.",
    },
    guideRatio: "2026 rule: 2:1 guide-to-climber ratio",
    garbageDeposit: "Refundable garbage deposit: USD 500 per expedition",
    overlapNotes: {
      combineWith: [
        "Sagarmatha National Park Permit",
        "Khumbu Pasang Lhamu Rural Municipality Fee",
      ],
      warnings: [
        "Climbing insurance covering high-altitude helicopter rescue is mandatory.",
      ],
      links: [
        {
          label: "Sagarmatha National Park Permit",
          href: "/Nepal-Permits/trekking/protected-area/sagarmatha-national-park",
        },
        {
          label: "Khumbu Pasang Lhamu Rural Municipality Fee",
          href: "/Nepal-Permits/trekking/local-municipality/khumbu-pasang-lhamu",
        },
      ],
    },
    eligibility: {
      needsIt: ["All climbers going above base camp toward the Island Peak summit"],
      doesNotNeedIt: ["Trekkers only hiking to Chhukung or Island Peak Base Camp without climbing"],
    },
    documents: [
      "Passport copy (6+ months validity)",
      "High-altitude mountaineering & evacuation insurance",
      "NMA-registered agency application & guide license",
    ],
    locations: [
      {
        name: "Nepal Mountaineering Association (NMA), Naxal",
        role: "Agency desk",
        arrangedBy: "agency_only",
        imageUrl: "/images/permits/nma-kathmandu-placeholder.jpg",
        mapsUrl: "https://maps.google.com/?q=Nepal+Mountaineering+Association+Kathmandu",
        hours: "Sun–Fri, 10:00 AM – 4:00 PM",
        paymentNote: "USD (processed by agency)",
        note: "Your agency handles the royalty payment and garbage deposit here.",
      },
    ],
    documentImage: {
      src: "/images/permits/nma-permit-placeholder.jpg",
      caption: "Sample NMA climbing permit showing peak name, validity window, and team roster.",
    },
    landmarkImage: {
      src: "/images/landmarks/island-peak-placeholder.jpg",
      caption: "Island Peak (Imja Tse) alpine ridge.",
    },
    relatedSlugs: ["sagarmatha-national-park"],
    relatedTrekSlugs: ["island-peak-trek"],
    requirements: { foreigner: true, saarc: true, nepali: true },
    displayOrder: 4,
  },
  {
    categorySlug: "special",
    subcategorySlug: "heritage",
    slug: "bhaktapur-durbar-square-entry",
    name: "Bhaktapur Durbar Square Entry Ticket",
    summary:
      "Municipal heritage entry ticket granting access to Bhaktapur's ancient city core, Durbar Square, and Nyatapola Temple.",
    arrangedBy: "self_apply",
    whoSummary: "All foreign, Chinese, and SAARC visitors entering Bhaktapur's heritage zone",
    quickCost: "Free – NPR 2,000",
    validity: "Single-day entry; extension up to 7 days at the gate with passport",
    locationMode: "any_one",
    durationType: "flat_entry",
    baseDurationDays: 1,
    maxDurationDays: 7,
    reentryRule: "Single entry",
    paymentMethod: "Cash NPR or USD",
    baseFees: {
      foreign: "NPR 2,000 / USD 15 (NTB's older table lists NPR 1,800 / USD 18)",
      saarc: "NPR 500 (Chinese nationals also NPR 500 with passport)",
      nepali: "Free",
      vatNote: "Official municipal rate (adjusted July 2025).",
    },
    rates: [
      { nationality: "foreigner", label: "Per entry", amount: 2000, currency: "NPR", unit: "per person", vatNote: "Official municipal rate (adjusted July 2025).", note: "USD 15 accepted. Municipal rate since July 2025; NTB's older table still lists NPR 1,800 / USD 18." },
      { nationality: "saarc", label: "Per entry", amount: 500, currency: "NPR", unit: "per person", vatNote: "Official municipal rate (adjusted July 2025).", note: "Chinese nationals: NPR 500 (passport compulsory)." },
      { nationality: "nepali", label: "Per entry", amount: 0, currency: "NPR", unit: "per person", vatNote: "Official municipal rate (adjusted July 2025)." },
    ],
    childRule: "Free for children under 10 years old.",
    extensionRule:
      "Single-day ticket by default. Ask at the gate for an extension of up to 7 days—bring your passport.",
    overlapNotes: {
      warnings: [
        "Chinese nationals qualify for the NPR 500 rate only when presenting their passport at the booth.",
        "Keep your ticket stub visible—random checks happen around Nyatapola and Dattatreya Squares.",
      ],
    },
    eligibility: {
      needsIt: [
        "Non-SAARC foreign visitors",
        "SAARC and Chinese nationals (discounted tier)",
      ],
      doesNotNeedIt: ["Nepali citizens", "Children under 10 years old"],
    },
    documents: [
      "Passport (required for Chinese/SAARC discount & multi-day ticket extensions)",
      "Cash (NPR or USD)",
    ],
    locations: [
      {
        name: "Bhaktapur Municipality Main Gate Ticket Booth",
        role: "At the gate",
        arrangedBy: "self_apply",
        imageUrl: "/images/permits/bhaktapur-booth-placeholder.jpg",
        mapsUrl: "https://maps.google.com/?q=Bhaktapur+Durbar+Square+Ticket+Counter",
        hours: "Daily, 7:00 AM – 6:00 PM (daylight hours)",
        paymentNote: "Cash NPR or USD",
        note: "Walk up directly to any official entry gate booth around the old city.",
      },
    ],
    documentImage: {
      src: "/images/permits/bhaktapur-ticket-placeholder.jpg",
      caption: "Sample Bhaktapur entry ticket—ask for an extension stamp at the booth if staying multiple days.",
    },
    landmarkImage: {
      src: "/images/landmarks/bhaktapur-nyatapola-placeholder.jpg",
      caption: "Bhaktapur Durbar Square / Nyatapola Temple.",
    },
    relatedSlugs: [],
    relatedTrekSlugs: [],
    requirements: { foreigner: true, saarc: true, nepali: false },
    displayOrder: 3,
  },
  {
    categorySlug: "special",
    subcategorySlug: "drone",
    slug: "caan-moha-drone-clearance",
    name: "CAAN & MoHA Drone Operations Permit",
    locationMode: "in_sequence",
    summary:
      "Multi-agency clearance required to legally fly unmanned aerial vehicles (UAVs/drones) in Nepal.",
    arrangedBy: "agency_only",
    whoSummary: "Travelers, filmmakers, and researchers flying drones in Nepal",
    quickCost: "CAAN registration + park fee",
    validity: "Duration of requested itinerary",
    durationType: "custom",
    advanceNoticeDays:
      "2–4 weeks for recreational flights outside parks; 6–14 weeks for commercial or restricted areas",
    paymentMethod: "Rastriya Banijya Bank / Connect IPS (via agency)",
    baseFees: {
      foreign: "USD 10 + 13% VAT (CAAN registration); DNPWC park fee extra",
      saarc: "USD 10 + 13% VAT (CAAN registration); DNPWC park fee extra",
      nepali: "USD 10 + 13% VAT (CAAN registration); DNPWC park fee extra",
      vatNote: "CAAN registration is USD 10 + 13% VAT. DNPWC park/filming fees are separate.",
    },
    costDetails: [
      { label: "CAAN registration", value: "USD 10 + 13% VAT" },
      { label: "DNPWC park / filming fee", value: "USD 1,500 (foreigners; e.g. Everest, Upper Mustang, Manaslu)" },
    ],
    rates: [],
    approvalChain: {
      steps: [
        "TIA Customs Red Channel — declare on arrival for Clearance Certificate",
        "CAAN (FSSD, Sinamangal) — registration & UIN; applies to all drones, even under 250g, and requires CE marking",
        "Ministry of Home Affairs (MoHA) — security clearance for foreign nationals",
        "Local / Park Authority — DNPWC, ACAP, MCAP, or Dept. of Archaeology if applicable",
      ],
      leadTimeDays:
        "2–4 weeks for recreational flights outside parks; 6–14 weeks for commercial or restricted areas",
    },
    overlapNotes: {
      warnings: [
        "Flying near airports, military bases, temples, or inside national parks without dedicated approval can lead to drone confiscation and fines.",
        "Bring printed copies of all approvals in your camera bag.",
      ],
    },
    eligibility: {
      needsIt: [
        "Anyone flying a drone for recreational, commercial, or documentary filming in Nepal, including sub-250g models",
      ],
      doesNotNeedIt: ["Travelers who do not bring or operate UAV/drone equipment"],
    },
    documents: [
      "Passport & Nepal visa copy",
      "Drone technical specs (model, weight, serial number, photo)",
      "CE marking certificate & UIN registration details",
      "Exact flight map, GPS coordinates, and schedule",
      "Registered Nepali agency/production partner recommendation letter",
    ],
    locations: [
      {
        name: "CAAN Head Office, Sinamangal (Kathmandu)",
        role: "Agency desk",
        arrangedBy: "agency_only",
        imageUrl: "/images/permits/caan-office-placeholder.jpg",
        mapsUrl: "https://maps.google.com/?q=Civil+Aviation+Authority+of+Nepal+Sinamangal",
        hours: "Sun–Fri, 10:00 AM – 4:00 PM",
        paymentNote: "Rastriya Banijya Bank / Connect IPS (via agency)",
        note: "Your agency or fixer coordinates TIA Customs, CAAN, MoHA, and local park authority clearances.",
      },
    ],
    documentImage: {
      src: "/images/permits/drone-clearance-placeholder.jpg",
      caption: "Sample CAAN/MoHA clearance letter listing approved dates, altitudes, and serial number.",
    },
    landmarkImage: {
      src: "/images/landmarks/nepal-aerial-himalaya-placeholder.jpg",
      caption: "Aerial view of the Himalayas.",
    },
    relatedSlugs: [],
    relatedTrekSlugs: [],
    requirements: { foreigner: true, saarc: true, nepali: true },
  },
];

function arrangementValue(value: Arrangement | undefined): string | null {
  if (value === "self_apply") return "self";
  if (value === "agency_only") return "agency";
  if (value === "either") return "both";
  return null;
}

async function seedSample(prisma: PrismaClient, sample: SeedSample) {
  const category = await prisma.permit.findFirst({
    where: { slug: sample.categorySlug, type: "category", parentId: null },
  });
  if (!category) throw new Error(`Missing category: ${sample.categorySlug}`);

  const subcategory = await prisma.permit.findFirst({
    where: {
      slug: sample.subcategorySlug,
      type: "subcategory",
      parentId: category.id,
    },
  });
  if (!subcategory) throw new Error(`Missing subcategory: ${sample.subcategorySlug}`);

  const locations = sample.locations.map((location) => ({
    name: location.name,
    role: location.role ?? null,
    arrangedBy: arrangementValue(location.arrangedBy),
    imageSrc: location.imageUrl ?? null,
    imageAlt: location.imageUrl ? location.name : null,
    mapsUrl: location.mapsUrl ?? null,
    hours: location.hours ?? null,
    paymentNote: location.paymentNote ?? null,
    note: location.note ?? null,
  }));

  const data: Prisma.PermitUncheckedUpdateInput = {
    name: sample.name,
    description: sample.summary,
    arrangedBy: arrangementValue(sample.arrangedBy),
    locationMode: sample.locationMode ?? null,
    durationType: sample.durationType ?? null,
    baseDurationDays: sample.baseDurationDays ?? null,
    maxDurationDays: sample.maxDurationDays ?? null,
    reentryRule: sample.reentryRule ?? null,
    paymentMethod: sample.paymentMethod ?? null,
    advanceNoticeDays: sample.advanceNoticeDays ?? null,
    advanceNationalities: sample.advanceNationalities ?? Prisma.DbNull,
    advanceApplicationNote: sample.advanceApplicationNote ?? null,
    vatNote: sample.baseFees.vatNote ?? null,
    lastVerified: new Date("2026-12-22T00:00:00.000Z"),
    quickSummary: [
      { label: "Who", value: sample.whoSummary },
      { label: "Cost", value: sample.quickCost },
      { label: "Where", value: locations[0]?.name ?? "" },
    ],
    costDetails: sample.costDetails ?? [
      { label: "Foreign", value: sample.baseFees.foreign },
      { label: "SAARC", value: sample.baseFees.saarc },
      { label: "Nepali", value: sample.baseFees.nepali },
    ],
    requirements: sample.requirements,
    validity: sample.validity,
    whereToGet: locations.map((location) => location.name),
    documents: sample.documents,
    whoNeeds: sample.eligibility.needsIt,
    whoDoesnt: sample.eligibility.doesNotNeedIt,
    relatedSlugs: sample.relatedSlugs,
    relatedTrekSlugs: sample.relatedTrekSlugs,
    childPolicy: sample.childRule ?? null,
    nrnPolicy: sample.nrnRule ?? null,
    extensionRule: sample.extensionRule ?? null,
    minGroup: sample.groupRule?.minPeople ?? null,
    guideRequired: sample.groupRule?.guideRequired ?? null,
    groupNote: sample.groupRule?.note ?? null,
    guideRatio: sample.guideRatio ?? null,
    garbageDeposit: sample.garbageDeposit ?? null,
    approvalChain: sample.approvalChain ?? Prisma.DbNull,
    overlapNotes: sample.overlapNotes ?? Prisma.DbNull,
    imageSrc: sample.documentImage.src,
    imageAlt: `${sample.name} sample permit`,
    imageCaption: sample.documentImage.caption,
    imageCredit: null,
  };

  const permit = await prisma.permit.upsert({
    where: { parentId_slug: { parentId: subcategory.id, slug: sample.slug } },
    update: data,
    create: {
      ...(data as Prisma.PermitUncheckedCreateInput),
      parentId: subcategory.id,
      type: "permit",
      slug: sample.slug,
      displayOrder: sample.displayOrder ?? 99,
    },
  });

  await prisma.permitRate.deleteMany({ where: { permitId: permit.id } });
  await prisma.permitImage.deleteMany({ where: { permitId: permit.id } });
  await prisma.permitLocation.deleteMany({ where: { permitId: permit.id } });

  if (sample.rates.length > 0) {
    await prisma.permitRate.createMany({
      data: sample.rates.map((rate, index) => ({
        permitId: permit.id,
        nationality: rate.nationality,
        label: rate.label ?? null,
        season: rate.season ?? null,
        days: rate.days ?? null,
        amount: rate.amount ?? null,
        extraDayAmount: rate.extraDayAmount ?? null,
        currency: rate.currency ?? null,
        unit: rate.unit ?? null,
        vatNote: rate.vatNote ?? null,
        note: rate.note ?? null,
        displayOrder: index + 1,
      })),
    });
  }

  await prisma.permitImage.createMany({
    data: [
      {
        permitId: permit.id,
        kind: "document",
        src: sample.documentImage.src,
        alt: `${sample.name} sample permit`,
        caption: sample.documentImage.caption,
        credit: null,
        displayOrder: 0,
      },
      {
        permitId: permit.id,
        kind: "landmark",
        src: sample.landmarkImage.src,
        alt: `${sample.name} landmark`,
        caption: sample.landmarkImage.caption,
        credit: null,
        displayOrder: 0,
      },
    ],
  });

  if (locations.length > 0) {
    await prisma.permitLocation.createMany({
      data: locations.map((location, index) => ({
        permitId: permit.id,
        ...location,
        displayOrder: index + 1,
      })),
    });
  }

  console.log(`✅ Seeded ${sample.name}`);
}

export async function seedPermitDetailSamples(prisma: PrismaClient) {
  console.log("🌱 Seeding sample permit detail content...\n");
  for (const sample of samples) {
    await seedSample(prisma, sample);
  }
}

if (process.argv[1]?.endsWith("permit-detail-samples.ts")) {
  const prisma = new PrismaClient();
  seedPermitDetailSamples(prisma)
    .catch((error) => {
      console.error("❌ Permit detail sample seed failed:", error);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
