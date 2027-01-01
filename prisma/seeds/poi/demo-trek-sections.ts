import { PrismaClient } from "@prisma/client";

/**
 * Temporary demo content for ONE trek (Everest Base Camp, poiId 100001) so the
 * new page structure can be reviewed before the real content pass. Rows are
 * flagged `isDemo`, hidden in production, and deleted once real records exist.
 *
 * Run: npx tsx prisma/seeds/poi/demo-trek-sections.ts
 */

const DEMO_POI_ID = 100001;

const route = {
  startName: "Lukla",
  startElevationM: 2860,
  highPointName: "Kala Patthar",
  highPointM: 5545,
  destinationName: "Everest Base Camp",
  destinationM: 5364,
  endName: "Lukla",
  endElevationM: 2860,
  distanceKm: 130,
  routeType: "round-trip",
  profile: [
    { day: 1, label: "Lukla", sleepM: 2860 },
    { day: 2, label: "Phakding", sleepM: 2610 },
    { day: 3, label: "Namche", sleepM: 3440, acclim: true },
    { day: 4, label: "Namche", sleepM: 3440 },
    { day: 5, label: "Tengboche", sleepM: 3860 },
    { day: 6, label: "Dingboche", sleepM: 4410, acclim: true },
    { day: 7, label: "Lobuche", sleepM: 4910 },
    { day: 8, label: "Gorak Shep", sleepM: 5164 },
    { day: 9, label: "EBC", sleepM: 5364, maxM: 5364 },
    { day: 10, label: "Kala Patthar", sleepM: 5164, maxM: 5545 },
    { day: 11, label: "Pheriche", sleepM: 4370 },
    { day: 12, label: "Namche", sleepM: 3440 },
    { day: 13, label: "Lukla", sleepM: 2860 },
    { day: 14, label: "Kathmandu", sleepM: 1400 },
  ],
};

const gettingThere = {
  inbound: {
    label: "Inbound · Day 1",
    meta: "200 km · 8–10 hrs",
    title: "Kathmandu → Manthali → Lukla",
    summary:
      "In peak season flights leave from Manthali (Ramechhap), a 4–5 hour road transfer from Kathmandu, because Lukla fog often closes the Kathmandu runway. Allow a full day either side.",
    options: [
      { label: "Shared jeep, Kathmandu → Manthali", cost: "NPR 2,000–3,000 (~$15–23)" },
      { label: "Twin Otter, Manthali → Lukla", cost: "$200–260 return" },
      { label: "Helicopter (weather backup)", cost: "$500+ per seat" },
    ],
  },
  outbound: {
    label: "Outbound · Day 14",
    meta: "200 km · 8–10 hrs",
    title: "Lukla → Manthali → Kathmandu",
    summary:
      "Morning flights are far more reliable than afternoon ones. If your international flight is within 48 hours, keep a spare day — Lukla cancellations are common in spring and autumn.",
    options: [
      { label: "Twin Otter, Lukla → Manthali", cost: "$180–240" },
      { label: "Shared jeep, Manthali → Kathmandu", cost: "NPR 2,000–3,000 (~$15–23)" },
    ],
  },
  buffer: {
    days: 2,
    title: "Build 2 buffer days",
    reasons: [
      "Lukla flights are weather-dependent — a cancelled morning can cost a full day.",
      "Permits and TIMS are checked at Monjo; keep your documents on you, not in the duffel.",
    ],
    tip: "Take motion-sickness tablets before the Manthali road if you are sensitive to switchbacks.",
  },
};

const accommodation = {
  stayType: "Teahouse",
  items: [
    {
      icon: "bed",
      label: "Rooms",
      text: "Twin rooms with foam mattresses and blankets. Above 4,000 m bathrooms are shared; hot showers cost NPR 200–400.",
    },
    {
      icon: "food",
      label: "Food",
      text: "Dal bhat, noodle soup, pasta and eggs. Vegetarian is easy; the menu shrinks and prices rise above Namche.",
    },
    {
      icon: "water",
      label: "Water",
      text: "Boiled water at teahouses or a filter. Treat all water; plastic bottle waste is a real problem on the trail.",
    },
    {
      icon: "power",
      label: "Power",
      text: "Charging is paid above Namche (NPR 100–300 per hour). Bring a power bank and a spare camera battery.",
    },
    {
      icon: "wifi",
      label: "Connectivity",
      text: "Ncell has signal in Namche and Tengboche; it fades above Dingboche. Everest Link Wi-Fi is patchy and paid.",
    },
    {
      icon: "resupply",
      label: "Resupply",
      text: "Namche is the last real shop for gear and snacks. Buy what you need there — prices double further up.",
    },
  ],
};

const safety = {
  insurance: {
    headline: "Helicopter evacuation cover is required above 4,000 m",
    points: [
      "Confirm your policy covers trekking to 6,000 m and helicopter evacuation, not just hospital treatment.",
      "Carry the insurer's 24-hour emergency number and your policy number on paper.",
      "Keep receipts — most policies reimburse rather than pay the operator directly.",
    ],
  },
  emergency: {
    headline: "Know your evacuation route before you need it",
    points: [
      "Descent is the treatment for severe AMS, HAPE and HACE — do not wait for a helicopter.",
      "Pheriche and Namche have medical posts; the Himalayan Rescue Association runs clinics in the Khumbu.",
      "Tell your group early if you feel unwell; altitude illness makes self-assessment unreliable.",
    ],
  },
};

const SECTIONS = [
  { key: "route", data: route },
  { key: "getting-there", data: gettingThere },
  { key: "accommodation", data: accommodation },
  { key: "safety", data: safety },
];

async function main() {
  const prisma = new PrismaClient();
  try {
    for (const section of SECTIONS) {
      await prisma.trekSection.upsert({
        where: { poiId_key: { poiId: DEMO_POI_ID, key: section.key } },
        create: { poiId: DEMO_POI_ID, key: section.key, data: section.data, isDemo: true },
        update: { data: section.data, isDemo: true },
      });
    }
    console.log(`Seeded ${SECTIONS.length} demo sections for poiId ${DEMO_POI_ID}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
