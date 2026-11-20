import type { Block, ItineraryDay } from "@/app/data/ebc-itinerary";

/**
 * Four ready-made sample trips shown on the AI planner page. Clicking one opens
 * the new-plan editor preloaded with these days — nothing is saved until the
 * user edits (draft) or presses Save.
 *
 * `id` values are stable so the same plan is reproducible; dates are filled in
 * at load time starting from today.
 */
export type SamplePlan = {
  slug: string;
  title: string;
  summary: string;
  coverImage: string;
  days: Omit<ItineraryDay, "dateISO">[];
};

const block = (b: Block): Block => b;

export const SAMPLE_PLANS: SamplePlan[] = [
  {
    slug: "kathmandu-1-day",
    title: "1 day roaming in Kathmandu",
    summary: "Thamel, Swayambhu, Durbar Square and Boudhanath in a single day",
    coverImage: "/images/kathmandu.webp",
    days: [
      {
        id: "ktm-d1",
        day: 1,
        title: "Roaming around Kathmandu",
        desc: "Thamel in the morning, then the stupas and squares that make Kathmandu.",
        location: "Kathmandu",
        lat: 27.7152,
        lng: 85.3102,
        elevation: "1,400m",
        blocks: [
          block({ id: "ktm-b1", image: "/images/pois/sample-ktm-b1.jpg", type: "place", title: "Swayambhunath (Monkey Temple)", address: "Swayambhu", lat: 27.7149, lng: 85.2905, desc: "Climb the 365 steps for the classic valley view before the crowds." }),
          block({ id: "ktm-b2", image: "/images/pois/sample-ktm-b2.jpg", type: "place", title: "Kathmandu Durbar Square", address: "Old town", lat: 27.7043, lng: 85.3071, desc: "Kumari Ghar, Hanuman Dhoka and the old royal palaces." }),
          block({ id: "ktm-b3", image: "/images/pois/sample-ktm-b3.jpg", type: "place", title: "Boudhanath Stupa", address: "Boudha", lat: 27.7215, lng: 85.362, desc: "Walk the kora at dusk with the butter lamps lit." }),
          block({ id: "ktm-b4", image: "/images/pois/sample-ktm-b4.jpg", type: "food", title: "Thamel dinner", address: "Thamel", desc: "Momo and Newari food spots around Thamel Marg." }),
          block({ id: "ktm-b5", type: "note", title: "Tickets & permits", desc: "Durbar Square entry ~NPR 1,000; Swayambhu ~NPR 200; Boudhanath ~NPR 400. No trekking permit is needed for city sightseeing — TIMS/ACAP only apply once you leave for the trail." }),
        ],
      },
    ],
  },
  {
    slug: "helambu-6-days",
    title: "6 days in the Helambu villages",
    summary: "A quiet Sherpa village trek close to Kathmandu — no flights needed",
    coverImage: "/treks/helambu-trek-1.webp",
    days: [
      { id: "hel-1", day: 1, title: "Drive to Sundarijal, walk to Chisapani", desc: "Leave Kathmandu early and climb through Shivapuri National Park to the ridge village of Chisapani.", location: "Chisapani", lat: 27.8833, lng: 85.4167, elevation: "2,194m", blocks: [
        block({ id: "hel-1a", type: "transport", title: "Drive to Sundarijal", mode: "car", from: "Kathmandu", to: "Sundarijal", time: "07:30" }),
        block({ id: "hel-1b", image: "/treks/helambu-trek-1.webp", type: "stay", title: "Lodge in Chisapani", address: "Chisapani" }),
        block({ id: "hel-1c", type: "note", title: "Permit", desc: "Shivapuri National Park entry fee is paid at the Sundarijal gate; carry your passport copy." }),
      ] },
      { id: "hel-2", day: 2, title: "Ridge walk to Kutumsang", desc: "Follow the ridge with Langtang views, through Pati Bhanjyang and Chipling.", location: "Kutumsang", lat: 27.9167, lng: 85.3167, elevation: "2,470m", blocks: [
        block({ id: "hel-2a", image: "/treks/helambu-trek-1.webp", type: "stay", title: "Teahouse in Kutumsang", address: "Kutumsang" }),
        block({ id: "hel-2b", image: "/treks/helambu-trek-1.webp", type: "food", title: "Dal bhat at the teahouse", address: "Kutumsang" }),
      ] },
      { id: "hel-3", day: 3, title: "Forest climb to Thadepati", desc: "A steady climb through rhododendron and oak to the high point of the trek.", location: "Thadepati", lat: 27.9333, lng: 85.2833, elevation: "3,690m", blocks: [
        block({ id: "hel-3a", image: "/treks/helambu-trek-1.webp", type: "stay", title: "Teahouse in Thadepati", address: "Thadepati" }),
        block({ id: "hel-3b", type: "note", title: "Cold night", desc: "Highest stop of the trek — ask for extra blankets." }),
      ] },
      { id: "hel-4", day: 4, title: "Descend to Melamchi Gaon", desc: "Drop into the Helambu valley through Sherpa settlements and monasteries.", location: "Melamchi Gaon", lat: 27.9333, lng: 85.35, elevation: "2,530m", blocks: [
        block({ id: "hel-4a", image: "/treks/helambu-trek-1.webp", type: "stay", title: "Sherpa homestay", address: "Melamchi Gaon" }),
      ] },
      { id: "hel-5", day: 5, title: "Walk to Sermathang", desc: "Short day across the valley to the largest village in Helambu.", location: "Sermathang", lat: 27.95, lng: 85.3167, elevation: "2,590m", blocks: [
        block({ id: "hel-5a", image: "/treks/helambu-trek-1.webp", type: "place", title: "Sermathang Monastery", address: "Sermathang" }),
        block({ id: "hel-5b", image: "/treks/helambu-trek-1.webp", type: "stay", title: "Teahouse in Sermathang", address: "Sermathang" }),
      ] },
      { id: "hel-6", day: 6, title: "Drive back to Kathmandu", desc: "Road down to Melamchi Bazaar and back to the city.", location: "Kathmandu", lat: 27.7172, lng: 85.324, elevation: "1,400m", blocks: [
        block({ id: "hel-6a", type: "transport", title: "Drive to Kathmandu", mode: "bus", from: "Sermathang", to: "Kathmandu", time: "08:00" }),
      ] },
    ],
  },
  {
    slug: "chitwan-2-days",
    title: "2 days Chitwan safari",
    summary: "Rhinos, canoe rides and a Tharu village in Sauraha",
    coverImage: "/images/chitwan.avif",
    days: [
      { id: "chi-1", day: 1, title: "Into the jungle at Sauraha", desc: "Canoe down the Rapti, walk the buffer forest and finish at a Tharu cultural show.", location: "Sauraha", lat: 27.5798, lng: 84.4939, elevation: "150m", blocks: [
        block({ id: "chi-1a", type: "transport", title: "Tourist bus to Sauraha", mode: "bus", from: "Kathmandu", to: "Sauraha", time: "07:00" }),
        block({ id: "chi-1b", image: "/images/pois/sample-chi-1b.jpg", type: "place", title: "Rapti River canoe ride", address: "Sauraha", lat: 27.5775, lng: 84.4905, desc: "Gharial crocodiles and kingfishers on the sandbanks." }),
        block({ id: "chi-1c", image: "/images/pois/sample-chi-1c.jpg", type: "place", title: "Tharu village walk", address: "Sauraha", lat: 27.575, lng: 84.498 }),
        block({ id: "chi-1d", type: "note", title: "Park permits", desc: "Chitwan National Park entry is ~NPR 2,000 per person plus ~NPR 500 for a guide per activity. Buy at the Sauraha entry office; carry your passport for the TIMS-free park ticket." }),
        block({ id: "chi-1e", image: "/images/pois/sample-chi-1e.jpg", type: "stay", title: "Lodge in Sauraha", address: "Sauraha" }),
      ] },
      { id: "chi-2", day: 2, title: "Jeep safari and back to the city", desc: "Morning jeep safari deep into the park, then the drive home.", location: "Sauraha", lat: 27.5403, lng: 84.4497, elevation: "150m", blocks: [
        block({ id: "chi-2a", image: "/images/pois/sample-chi-2a.jpg", type: "place", title: "Jeep safari (Kasara side)", address: "Chitwan National Park", lat: 27.5403, lng: 84.4497, desc: "Best odds of one-horned rhino early morning." }),
        block({ id: "chi-2b", image: "/images/pois/sample-chi-2b.jpg", type: "place", title: "Elephant breeding centre", address: "Khorsor", lat: 27.57, lng: 84.47 }),
        block({ id: "chi-2c", type: "transport", title: "Bus back to Kathmandu", mode: "bus", from: "Sauraha", to: "Kathmandu", time: "13:00" }),
      ] },
    ],
  },
  {
    slug: "pokhara-2-days",
    title: "2 days relaxing in Pokhara",
    summary: "Lakeside mornings, Sarangkot sunrise and the Peace Pagoda",
    coverImage: "/images/pokhara.jpg",
    days: [
      { id: "pok-1", day: 1, title: "Lakeside and Phewa Lake", desc: "Easy first day: boat on the lake, walk Lakeside and eat by the water.", location: "Pokhara", lat: 28.2096, lng: 83.9856, elevation: "820m", blocks: [
        block({ id: "pok-1a", type: "transport", title: "Tourist bus to Pokhara", mode: "bus", from: "Kathmandu", to: "Pokhara", time: "07:00" }),
        block({ id: "pok-1b", image: "/images/pois/sample-pok-1b.jpg", type: "place", title: "Phewa Lake boat ride", address: "Lakeside", lat: 28.213, lng: 83.955 }),
        block({ id: "pok-1c", image: "/images/pois/sample-pok-1c.jpg", type: "place", title: "Tal Barahi Temple", address: "Phewa Lake", lat: 28.2095, lng: 83.9585 }),
        block({ id: "pok-1d", image: "/images/pois/sample-pok-1d.jpg", type: "food", title: "Lakeside dinner", address: "Lakeside" }),
        block({ id: "pok-1e", image: "/images/pois/sample-pok-1e.jpg", type: "stay", title: "Hotel near Lakeside", address: "Pokhara" }),
      ] },
      { id: "pok-2", day: 2, title: "Sarangkot sunrise and the Peace Pagoda", desc: "Early drive up for the Annapurna panorama, then a slow walk down.", location: "Pokhara", lat: 28.2436, lng: 83.949, elevation: "1,600m", blocks: [
        block({ id: "pok-2a", image: "/images/pois/sample-pok-2a.jpg", type: "place", title: "Sarangkot viewpoint", address: "Sarangkot", lat: 28.2436, lng: 83.949, desc: "Sunrise over Annapurna and Machhapuchhre." }),
        block({ id: "pok-2b", image: "/images/pois/sample-pok-2b.jpg", type: "place", title: "World Peace Pagoda", address: "Pumdikot side", lat: 28.206, lng: 83.94 }),
        block({ id: "pok-2c", type: "transport", title: "Bus back to Kathmandu", mode: "bus", from: "Pokhara", to: "Kathmandu", time: "14:00" }),
      ] },
    ],
  },
];

export function getSamplePlan(slug: string | undefined | null): SamplePlan | undefined {
  if (!slug) return undefined;
  return SAMPLE_PLANS.find((s) => s.slug === slug);
}
