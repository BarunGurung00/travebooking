/**
 * Trek-specific guide copy for the trek detail page.
 *
 * Every string here is derived from fields that actually exist on `TrekDetail`
 * (difficulty, maxAltitudeM, durationDays, bestSeasons, requiredPermitSlugs)
 * instead of being written for one trek and shipped to all of them. So Poon Hill
 * (4 days, 3,210 m, Easy) and Kanchenjunga (21 days, 5,143 m, Strenuous) no
 * longer share EBC's temperatures, packing list or 7/10 difficulty rating.
 */

export type TrekFacts = {
  name: string;
  difficulty: string;
  maxAltitudeM: number;
  durationDays: number;
  permitSlugs: string[];
  bestSeasons?: unknown;
};

export type Faq = { q: string; a: string };

/** Permits that legally require a registered guide (and usually two trekkers). */
const REGISTERED_GUIDE_SLUGS = new Set([
  "upper-mustang",
  "nar-phu-valley",
  "manaslu",
  "tsum-valley",
  "kanchenjunga",
]);

const SCORE_BY_DIFFICULTY: Record<string, number> = {
  Easy: 2,
  Moderate: 4,
  Challenging: 6,
  Strenuous: 8,
};

/** 1–10 effort rating from the trek's own grading, length and high point. */
export function difficultyScore({ difficulty, maxAltitudeM, durationDays }: TrekFacts): number {
  const base = SCORE_BY_DIFFICULTY[difficulty] ?? 5;
  const altitudeBump = maxAltitudeM >= 5800 ? 2 : maxAltitudeM >= 5000 ? 1 : 0;
  const lengthBump = durationDays >= 14 ? 1 : 0;
  return Math.max(1, Math.min(10, base + altitudeBump + lengthBump));
}

function scoreRationale(facts: TrekFacts): string {
  const effort =
    facts.maxAltitudeM >= 4000
      ? "altitude is the main challenge, not the distance"
      : "daily ascent and distance matter more than altitude here";
  return `Based on the ${facts.difficulty.toLowerCase()} difficulty grading, ${facts.durationDays} days on the trail and a high point of ${facts.maxAltitudeM.toLocaleString()} m — ${effort}.`;
}

function nightTemperature(maxAltitudeM: number): string {
  if (maxAltitudeM < 3000) return "around 0 °C";
  if (maxAltitudeM < 4000) return "-5 °C to 5 °C";
  if (maxAltitudeM < 5000) return "-10 °C to 0 °C";
  return "-20 °C to -10 °C";
}

function permitLabel(slug: string): string {
  if (slug === "e-tims-registration") return "e-TIMS registration";
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function seasonText(bestSeasons: unknown): string {
  if (Array.isArray(bestSeasons)) {
    const seasons = bestSeasons.filter((s): s is string => typeof s === "string" && s.trim().length > 0);
    if (seasons.length > 0) return seasons.join(" and ");
  }
  return "Spring (Mar–May) and autumn (Sep–Nov) — the two standard windows in Nepal";
}

function altitudeAnswer(maxAltitudeM: number): string {
  if (maxAltitudeM < 2500) {
    return `The route stays below 2,500 m, so altitude sickness is not a realistic concern on this trek. Normal fitness and hydration are enough.`;
  }
  if (maxAltitudeM < 3500) {
    return `You reach ${maxAltitudeM.toLocaleString()} m — enough to notice. Expect breathlessness on the climbs and the odd mild headache; both normally ease once you descend.`;
  }
  if (maxAltitudeM < 4500) {
    return `The high point is ${maxAltitudeM.toLocaleString()} m. Above 3,000 m there is a real risk of acute mountain sickness (AMS), so keep the ascent gradual, drink more than you think you need, and treat any headache that worsens at rest as a signal to stop climbing.`;
  }
  if (maxAltitudeM < 5500) {
    return `At ${maxAltitudeM.toLocaleString()} m you are firmly in the altitude zone. Most itineraries of this length build in an acclimatisation day — take it, and never ascend to sleep with symptoms. Descending is the only reliable treatment.`;
  }
  return `This route tops out at ${maxAltitudeM.toLocaleString()} m, where supplementary oxygen is sometimes carried and many trekkers feel some symptoms. Do not skip acclimatisation days, know the difference between a headache and confusion, and be ready to descend. Insurance must cover helicopter evacuation at this altitude.`;
}

function fitnessAnswer(facts: TrekFacts): string {
  if (facts.difficulty === "Easy") {
    return `Comfortable for most people with average fitness. If you can walk 3–4 hours on hilly ground with a light daypack, you are ready. Add a few weeks of regular walking to make ${facts.durationDays} days on the trail pleasant rather than tiring.`;
  }
  if (facts.difficulty === "Moderate") {
    return `You should be able to walk 5–6 hours a day for ${facts.durationDays} days with a 6–8 kg daypack. Build up with long weekend hikes and stair climbing for 6–8 weeks before you go.`;
  }
  if (facts.difficulty === "Challenging") {
    return `Expect 6–7 hours of walking on consecutive days at altitude, with sustained climbs. Train for 8–12 weeks: long loaded hikes, stairs, and back-to-back days out. Being strong helps, but pacing yourself above ${Math.min(facts.maxAltitudeM, 4000).toLocaleString()} m matters more.`;
  }
  return `This is a serious trek: long days, steep ground and sustained time above 5,000 m. Train for at least 12 weeks with loaded back-to-back hikes (8–10 kg, 800–1,000 m of gain) and arrive with a reserve of fitness rather than exactly enough.`;
}

function durationAnswer(facts: TrekFacts): string {
  const buffer = facts.maxAltitudeM >= 4500 || facts.durationDays >= 12 ? 3 : 2;
  return `The route itself is ${facts.durationDays} days. Budget ${buffer} extra days for travel to and from the trailhead${facts.maxAltitudeM >= 4500 ? ", plus a weather buffer for mountain flights" : ""}. If you are flying in from abroad, add at least one night in Kathmandu either side.`;
}

function permitAnswer(facts: TrekFacts): string {
  if (facts.permitSlugs.length === 0) {
    return `No special permits are listed for this trek. Carry your passport and a few passport photos anyway — checkpoints can ask for them.`;
  }
  const names = facts.permitSlugs.map(permitLabel).join(", ");
  const needsGuide = facts.permitSlugs.some((slug) => REGISTERED_GUIDE_SLUGS.has(slug));
  const guideNote = needsGuide
    ? facts.permitSlugs.length > 1
      ? " At least one of these is a restricted-area permit, which can only be issued through a registered agency with a licensed guide, usually for a minimum of two trekkers."
      : " It is a restricted-area permit, which can only be issued through a registered agency with a licensed guide, usually for a minimum of two trekkers."
    : "";
  return `${facts.permitSlugs.length} permit${facts.permitSlugs.length > 1 ? "s are" : " is"} required: ${names}.${guideNote} Fees are set by the government and change — check the permit pages for current prices and where to get each one.`;
}

/** 5–6 trek-specific FAQs, replacing the old Namche/Gorakshep answer on every page. */
export function trekFaqs(facts: TrekFacts): Faq[] {
  const faqs: Faq[] = [
    { q: `How fit do I need to be for the ${facts.name}?`, a: fitnessAnswer(facts) },
    { q: `Is altitude sickness a risk on this trek?`, a: altitudeAnswer(facts.maxAltitudeM) },
    {
      q: `How cold does it get?`,
      a: `At the high point (${facts.maxAltitudeM.toLocaleString()} m) expect nights of ${nightTemperature(facts.maxAltitudeM)} in spring and autumn, and colder in winter. Lower down it is milder, but teahouses are unheated${facts.durationDays >= 8 ? " — a warm evening layer is not optional" : " — bring one for the evening even on a short trek"}.`,
    },
    { q: `How many days should I budget?`, a: durationAnswer(facts) },
    { q: `Which permits do I need?`, a: permitAnswer(facts) },
    { q: `When is the best time to trek?`, a: `${seasonText(facts.bestSeasons)}. Outside those windows expect either monsoon rain (Jun–Aug) or snow and closed high passes (Dec–Feb).` },
  ];
  if (facts.durationDays >= 5) {
    faqs.push({
      q: `Can I drink the water?`,
      a: `Not straight from the tap. Use purification tablets or a filter, or buy boiled water at teahouses. On a ${facts.durationDays}-day trek a filter pays for itself quickly and saves a lot of plastic.`,
    });
  }
  return faqs;
}

export type PackingLists = { clothing: string[]; equipment: string[] };

/** Packing lists that scale with the trek's high point and length. */
export function packingLists({ maxAltitudeM, durationDays }: TrekFacts): PackingLists {
  const clothing = [
    "Moisture-wicking base layers (2–3)",
    "Fleece or soft-shell mid layer",
    "Waterproof jacket and trousers",
    "Broken-in waterproof boots",
    "Sun hat and warm beanie",
  ];
  if (maxAltitudeM >= 3800) {
    clothing.push("Down jacket (essential above 3,800 m)");
    clothing.push("Insulated gloves and thermal leggings");
  }
  if (maxAltitudeM >= 5000) {
    clothing.push("Heavyweight down or layered system for the high camps");
    clothing.push("Neck gaiter and extra warm socks");
  }

  const equipment = [
    "Trekking poles",
    "Headlamp and spare batteries",
    "Reusable water bottles (2 × 1 L)",
    "Sunscreen and lip balm",
    "Personal first-aid kit",
  ];
  if (maxAltitudeM >= 4000) {
    equipment.push("Category 4 sunglasses for glacier glare");
    equipment.push("Sleeping bag rated to -15 °C");
  }
  if (maxAltitudeM >= 5000) {
    equipment.push("Sleeping bag liner and insulated boot liners");
    equipment.push("Water purification (tablets or filter)");
  }
  if (durationDays >= 10) {
    equipment.push("Power bank (teahouse charging is slow and paid)");
    equipment.push("Small laundry kit for a two-week trip");
  }
  return { clothing, equipment };
}

export type SafetyContent = {
  headline: string;
  acclimatisation: string;
  symptoms: string[];
  treatment: string[];
};

export function safetyContent({ maxAltitudeM, durationDays }: TrekFacts): SafetyContent {
  if (maxAltitudeM < 2500) {
    return {
      headline: `This trek stays below 2,500 m, so altitude illness is very unlikely.`,
      acclimatisation: `No acclimatisation days are needed. Watch for ordinary trekking issues — blisters, dehydration and weather — instead.`,
      symptoms: ["Unlikely at this altitude", "Headache from dehydration is the usual culprit"],
      treatment: ["Rest and rehydrate", "Descend if symptoms are unexplained"],
    };
  }
  if (maxAltitudeM < 4000) {
    return {
      headline: `You reach ${maxAltitudeM.toLocaleString()} m — mild altitude symptoms are possible on the climb.`,
      acclimatisation: `Ascend steadily, climb high and sleep low where the route allows, and drink more than you think you need. Mild breathlessness on the ascent is normal.`,
      symptoms: ["Mild: headache, fatigue, poor sleep", "Severe: breathlessness at rest, vomiting, confusion"],
      treatment: ["Mild: rest, hydrate, do not ascend further", "Severe: descend immediately and seek help"],
    };
  }
  if (maxAltitudeM < 5000) {
    return {
      headline: `At ${maxAltitudeM.toLocaleString()} m, acute mountain sickness is a genuine risk for anyone.`,
      acclimatisation: `Above 3,000 m keep daily sleeping gains under 500 m, and take the acclimatisation day your itinerary allows. On a ${durationDays}-day route, pace yourself rather than banking on fitness.`,
      symptoms: ["Mild: headache, nausea, fatigue, dizziness", "Severe: breathlessness at rest, confusion, ataxia"],
      treatment: ["Mild: rest, hydrate, no further ascent", "Severe: DESCEND, then evacuate if symptoms persist"],
    };
  }
  return {
    headline: `${maxAltitudeM.toLocaleString()} m is high altitude — assume some symptoms and plan for them.`,
    acclimatisation: `Every ascent above 4,500 m should be slow and every acclimatisation day taken. Know your own oxygen saturation baseline, avoid alcohol and sedatives, and tell your group early if you feel unwell. Rescue insurance covering helicopter evacuation at this altitude is mandatory in practice.`,
    symptoms: ["Mild: headache, nausea, dizziness, fatigue", "Severe: breathlessness at rest, confusion, inability to walk straight"],
    treatment: ["Mild: rest, hydrate, stop ascending", "Severe: DESCEND immediately — descent is the treatment"],
  };
}

export type TrainingBlock = { key: string; title: string; points: { label: string; text: string }[] };

/** Training plan that matches the grading instead of telling every trek it is 7/10. */
export function trainingPlan(facts: TrekFacts): TrainingBlock[] {
  const blocks: TrainingBlock[] = [];

  if (facts.difficulty === "Easy") {
    blocks.push({
      key: "block-0",
      title: "Weeks 1–4: Get walking",
      points: [
        { label: "Cardio:", text: "3–4 walks a week, 45–60 minutes, with some hills or stairs." },
        { label: "Strength:", text: "Two short sessions of squats, lunges and calf raises — enough for a long descent." },
      ],
    });
    blocks.push({
      key: "block-1",
      title: "Final 2 weeks: Trek-specific",
      points: [
        { label: "Long hikes:", text: "One 3–4 hour walk with a 5 kg pack each weekend." },
        { label: "Back-to-back:", text: "Two consecutive walking days, so your legs learn to repeat." },
      ],
    });
  } else if (facts.difficulty === "Moderate") {
    blocks.push({
      key: "block-0",
      title: "Weeks 1–4: Base building",
      points: [
        { label: "Cardio:", text: "3–4 sessions a week, 45–75 minutes — hiking, cycling or stairs." },
        { label: "Strength:", text: "Lunges, step-ups, squats and calf raises twice a week." },
      ],
    });
    blocks.push({
      key: "block-1",
      title: "Weeks 5–8: Trek-specific",
      points: [
        { label: "Long hikes:", text: "5–6 hours with a 6–8 kg pack, 500–700 m of gain." },
        { label: "Back-to-back:", text: "Hike Saturday and Sunday to rehearse consecutive days." },
      ],
    });
  } else if (facts.difficulty === "Challenging") {
    blocks.push({
      key: "block-0",
      title: "Weeks 1–4: Base building",
      points: [
        { label: "Cardio:", text: "4 sessions a week, 60 minutes, with one long session at the weekend." },
        { label: "Strength:", text: "Weighted step-ups and squats (8–10 kg) twice a week, plus core." },
      ],
    });
    blocks.push({
      key: "block-1",
      title: "Weeks 5–8: Trek-specific",
      points: [
        { label: "Long hikes:", text: "6–7 hours with an 8–10 kg pack and 700–900 m of gain." },
        { label: "Back-to-back:", text: "Two consecutive big days each weekend, resting properly between them." },
      ],
    });
  } else {
    blocks.push({
      key: "block-0",
      title: "Weeks 1–4: Base building",
      points: [
        { label: "Cardio:", text: "4–5 sessions a week, 60–90 minutes, including sustained climbs." },
        { label: "Strength:", text: "Heavy weighted step-ups, split squats and calf raises twice a week." },
      ],
    });
    blocks.push({
      key: "block-1",
      title: "Weeks 5–10: Trek-specific",
      points: [
        { label: "Long hikes:", text: "7–8 hours with a 10–12 kg pack and 900–1,000 m of gain." },
        { label: "Back-to-back:", text: "Two consecutive long days weekly, plus one 10-hour day before you taper." },
      ],
    });
  }

  blocks.push({
    key: `block-${blocks.length}`,
    title: "Before you go",
    points: [
      {
        label: "Taper:",
        text: `Ease off in the final week — arrive at the trailhead rested, not overtrained.`,
      },
      {
        label: "Altitude prep:",
        text:
          facts.maxAltitudeM >= 4500
            ? `This trek reaches ${facts.maxAltitudeM.toLocaleString()} m. No training fully prevents altitude sickness; read up on AMS, know the symptoms and plan to descend if they appear.`
            : `The high point is ${facts.maxAltitudeM.toLocaleString()} m — modest, but still worth knowing the AMS symptoms before you climb.`,
      },
    ],
  });

  return blocks;
}

/** Everything the view needs, in one call. */
export function buildTrekGuide(facts: TrekFacts) {
  return {
    score: difficultyScore(facts),
    scoreRationale: scoreRationale(facts),
    faqs: trekFaqs(facts),
    packing: packingLists(facts),
    safety: safetyContent(facts),
    training: trainingPlan(facts),
  };
}
