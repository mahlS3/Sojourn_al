import { datesBetween, nowIso, uid } from "./time";
import type { Day, Item, ItemStatus, ItemType, Place, Review, TripDoc } from "./types";

/**
 * The Bangkok test trip, 1 to 10 Dec 2026 (section 9), as demo data.
 * Times, prices and reviews are made up for the demo; the places and the story are from the trip.
 */

type P = [name: string, lat?: number, lng?: number];
const PLACES: Record<string, P> = {
  erawan: ["Erawan Shrine", 13.7445, 100.5404],
  centralworld: ["CentralWorld", 13.7466, 100.5393],
  hotel: ["Hotel, Pratunam", 13.7517, 100.5413],
  hightide: ["High Tide", 13.7243, 100.5126],
  songwat: ["Song Wat Road", 13.7389, 100.508],
  warehouse30: ["Warehouse 30", 13.7275, 100.515],
  iconsiam: ["ICONSIAM", 13.7266, 100.5103],
  trainmarket: ["Train Night Market", 13.6935, 100.6475],
  watarun: ["Wat Arun", 13.7437, 100.4889],
  oldcity: ["Old city (Rattanakosin)", 13.7516, 100.4927],
  kohlarn: ["Koh Larn, Tawaen Beach", 12.9195, 100.7836],
  balihai: ["Bali Hai Pier, Pattaya", 12.9257, 100.8714],
  walkingstreet: ["Walking Street, Pattaya", 12.9273, 100.8724],
  bigbuddha: ["Big Buddha (Wat Phra Yai)", 12.9139, 100.8687],
  rajamangala: ["Rajamangala Stadium", 13.7553, 100.6223],
  lumpini: ["Lumpini Park", 13.7314, 100.5417],
  koreanbbq: ["Korean BBQ, CentralWorld", 13.7468, 100.5397],
  platinum: ["Platinum Fashion Mall", 13.7502, 100.5404],
  sampeng: ["Sampeng Lane", 13.7418, 100.5047],
  talatnoi: ["Talat Noi", 13.733, 100.5137],
  siphraya: ["Si Phraya Pier", 13.7302, 100.5132],
  khaosan: ["Khao San Road", 13.7589, 100.4974],
  rambuttri: ["Soi Rambuttri", 13.7612, 100.4958],
  chatramue: ["ChaTraMue, Platinum", 13.7503, 100.5406],
  suvarnabhumi: ["Suvarnabhumi Airport", 13.69, 100.7501],
};

type I = {
  day: number;
  title: string;
  type: ItemType;
  place?: keyof typeof PLACES;
  start?: string;
  end?: string;
  status?: ItemStatus;
  hard?: boolean;
  checked?: boolean;
  note?: string;
  planned?: number;
  actual?: number;
  review?: Review;
};

const ITEMS: I[] = [
  { day: 1, title: "Land and check in", type: "stay", place: "hotel", start: "14:00", planned: 9800, actual: 9800, status: "booked", note: "Room 9. Late check-out asked for on the last night." },
  { day: 1, title: "Erawan Shrine", type: "place", place: "erawan", start: "17:30", status: "done", note: "Dancers were on. Jasmine garlands everywhere." },
  { day: 1, title: "CentralWorld wander", type: "activity", place: "centralworld", start: "18:30", status: "done" },

  { day: 2, title: "BTS day passes", type: "transport", start: "09:30", planned: 300, actual: 300, status: "done" },
  { day: 2, title: "Lunch at High Tide", type: "food", place: "hightide", start: "12:30", status: "done", actual: 1240,
    review: { rating: 5, whatIHad: "Crab fried rice and a coconut shake", thoughts: "River view, slow and lovely. The best lunch of the trip.", verdict: "go_back" } },
  { day: 2, title: "Song Wat Road", type: "place", place: "songwat", start: "14:30", status: "done" },
  { day: 2, title: "Warehouse 30", type: "place", place: "warehouse30", start: "15:30", status: "done", review: { rating: 4, whatIHad: "", thoughts: "Old warehouses turned into shops and a cafe. Very photogenic.", verdict: "go_back" } },
  { day: 2, title: "Ferry to ICONSIAM", type: "transport", place: "iconsiam", start: "17:30", actual: 32, status: "done" },
  { day: 2, title: "Tourist boat back", type: "transport", start: "20:00", actual: 60, status: "done" },

  { day: 3, title: "McDonald's breakfast", type: "food", start: "09:00", actual: 210, status: "done", review: { rating: 3, whatIHad: "Samurai pork burger set", thoughts: "Fast, fine, exactly what we needed.", verdict: "fine" } },
  { day: 3, title: "CentralWorld shopping", type: "activity", place: "centralworld", start: "11:00", status: "done" },
  { day: 3, title: "Friend at the BTS concert", type: "activity", start: "18:00", status: "done", note: "Split up for the evening." },
  { day: 3, title: "Train Night Market (Nathan)", type: "activity", place: "trainmarket", start: "19:00", status: "done", note: "Kimono, and a first motorcycle ride." },
  { day: 3, title: "Meet up at the hotel", type: "note", place: "hotel", start: "23:00", status: "done" },

  { day: 4, title: "Wat Arun in traditional Thai dress", type: "activity", place: "watarun", start: "09:00", planned: 800, actual: 700, status: "done", note: "Dress rental across the road. Cover photo day." },
  { day: 4, title: "Old city at night, fireworks", type: "activity", place: "oldcity", start: "21:00", status: "skipped", note: "The fireworks never came. We waited anyway, and it was still a good night." },

  { day: 5, title: "Ferry to Koh Larn", type: "transport", place: "balihai", start: "09:30", actual: 60, status: "done" },
  { day: 5, title: "Tawaen Beach", type: "place", place: "kohlarn", start: "11:00", status: "done", note: "Stayed for one more swim." },
  { day: 5, title: "Last boat back", type: "transport", place: "kohlarn", start: "17:00", hard: true, checked: false, status: "planned", note: "Last public boat 17:00? Never checked. The boats had stopped; we got a boat home in the dark (Snap Map shows it at 8:14 pm)." },
  { day: 5, title: "Walking Street at night", type: "place", place: "walkingstreet", start: "21:30", status: "done" },

  { day: 6, title: "Walking Street in the morning", type: "place", place: "walkingstreet", start: "09:00", status: "done" },
  { day: 6, title: "Big Buddha", type: "place", place: "bigbuddha", start: "10:30", status: "done" },
  { day: 6, title: "Bus to Bangkok", type: "transport", start: "13:00", end: "15:30", planned: 260, actual: 260, status: "booked" },
  { day: 6, title: "Photos outside the stadium", type: "activity", place: "rajamangala", start: "17:00", status: "done" },
  { day: 6, title: "Train Night Market again", type: "activity", place: "trainmarket", start: "19:30", status: "done" },

  { day: 7, title: "Lumpini Park bike ride", type: "activity", place: "lumpini", start: "08:30", actual: 100, status: "done", note: "Monitor lizards!" },
  { day: 7, title: "Coffee and chocolate cake", type: "food", start: "11:00", actual: 260, status: "done", review: { rating: 4, whatIHad: "Hot latte, chocolate cake", thoughts: "A pause after the bikes.", verdict: "fine" } },
  { day: 7, title: "CentralWorld", type: "activity", place: "centralworld", start: "14:00", status: "done" },
  { day: 7, title: "Korean BBQ", type: "food", place: "koreanbbq", start: "19:00", actual: 1100, status: "done", review: { rating: 5, whatIHad: "Pork belly set, kimchi pancake", thoughts: "Generous banchan, quick grill. Would go again on day one next time.", verdict: "go_back" } },

  { day: 8, title: "Platinum", type: "place", place: "platinum", start: "10:00", status: "done" },
  { day: 8, title: "Sampeng Lane", type: "place", place: "sampeng", start: "12:30", status: "done" },
  { day: 8, title: "Talat Noi", type: "place", place: "talatnoi", start: "15:00", status: "done", note: "Street art and the black cat." },
  { day: 8, title: "Find Si Phraya pier", type: "transport", place: "siphraya", start: "18:15", status: "done", note: "Got lost finding it. Allow 20 minutes." },
  { day: 8, title: "Smile Riverside cruise", type: "booking", start: "19:15", end: "21:15", planned: 1700, status: "needs_confirming", note: "Booked through the hotel desk. Confirm the pier and pick-up time." },
  { day: 8, title: "Khao San via Soi Rambuttri", type: "place", place: "khaosan", start: "21:45", status: "done" },

  { day: 9, title: "ChaTraMue tea at Platinum", type: "food", place: "chatramue", start: "11:00", actual: 180, status: "done", review: { rating: 5, whatIHad: "Thai milk tea, less sweet", thoughts: "Bought tea mix to take home as gifts.", verdict: "go_back" } },
  { day: 9, title: "Pool day", type: "activity", place: "hotel", start: "14:00", status: "done", note: "Photos to come." },

  { day: 10, title: "Flight home", type: "transport", place: "suvarnabhumi", start: "01:05", hard: true, checked: true, status: "booked", note: "Leave the hotel by 22:00 on the 9th." },

  // The inbox: ideas not yet given a day
  { day: 0, title: "Chinatown street food night", type: "food", status: "idea" },
  { day: 0, title: "Jim Thompson House", type: "place", status: "idea" },
  { day: 0, title: "Thai cooking class", type: "activity", status: "idea", planned: 1500 },
];

const DAY_INFO: [title: string, three: string][] = [
  ["Arrival", "jasmine, heat, finally"],
  ["The river", "boats, crab, warehouses"],
  ["Splitting up", "concert, kimono, motorbike"],
  ["Wat Arun", "silk, temples, no fireworks"],
  ["Koh Larn", "one more swim"],
  ["Back to Bangkok", "Buddha, bus, market"],
  ["Lumpini", "bikes, lizards, BBQ"],
  ["Chinatown and the cruise", "lost, found, lights"],
  ["Pool day", "tea, shopping, sun"],
  ["Home", "1 am, goodbye"],
];

/** Story photos on the site, placed on the days they belong to. */
export const SEED_PHOTOS: { src: string; day: number | null; time: string | null; caption: string; item?: string }[] = [
  { src: "/images/story/bangkok-2.jpg", day: 1, time: "15:10:00", caption: "Blue orchids in the lobby" },
  { src: "/images/story/bangkok-7.jpg", day: 1, time: "15:20:00", caption: "Room 9" },
  { src: "/images/story/heron-garden.jpg", day: 1, time: "19:40:00", caption: "The heron garden" },
  { src: "/images/story/bangkok-1.jpg", day: 2, time: "15:42:00", caption: "Warehouse 30", item: "Warehouse 30" },
  { src: "/images/story/bangkok-4.jpg", day: 3, time: "21:05:00", caption: "Train Night Market", item: "Train Night Market (Nathan)" },
  { src: "/images/story/bangkok-sunrise.jpg", day: 4, time: "06:20:00", caption: "Sunrise from the roof" },
  { src: "/images/story/mirror-selfie-thai-mural.jpg", day: 4, time: "08:30:00", caption: "Before the dress rental" },
  { src: "/images/story/burgundy-bus.jpg", day: 6, time: "12:50:00", caption: "Our bus to Bangkok", item: "Bus to Bangkok" },
  { src: "/images/story/bangkok-3.jpg", day: 7, time: "08:50:00", caption: "Lumpini Park", item: "Lumpini Park bike ride" },
  { src: "/images/story/bangkok-8.jpg", day: 7, time: "11:15:00", caption: "Latte and cake", item: "Coffee and chocolate cake" },
  { src: "/images/story/bangkok-5.jpg", day: 8, time: "15:25:00", caption: "The Talat Noi cat", item: "Talat Noi" },
  { src: "/images/story/bangkok-6.jpg", day: null, time: null, caption: "Sent over chat, no date" },
];

export function buildBangkokDoc(): TripDoc {
  const now = nowIso();
  const tripId = uid();
  const dates = datesBetween("2026-12-01", "2026-12-10");
  const days: Day[] = dates.map((date, i) => ({ id: uid(), date, title: DAY_INFO[i][0], note: "", threeWords: DAY_INFO[i][1] }));
  days[4].hideAmounts = true;
  days[4].note = "No amounts on this page. Just the story: one more swim, the boats had stopped, and we came home in the dark.";

  const places: Place[] = [];
  const placeIds: Record<string, string> = {};
  for (const [key, [name, lat, lng]] of Object.entries(PLACES)) {
    const id = uid();
    placeIds[key] = id;
    places.push({ id, name, lat, lng });
  }

  const items: Item[] = ITEMS.map((s) => ({
    id: uid(),
    dayId: s.day ? days[s.day - 1].id : null,
    type: s.type,
    title: s.title,
    start: s.start,
    end: s.end,
    hardTime: !!s.hard,
    hardTimeChecked: !!s.checked,
    status: s.status ?? "planned",
    placeId: s.place ? placeIds[s.place] : undefined,
    note: s.note ?? "",
    attachments: [],
    plannedCost: s.planned,
    actualCost: s.actual,
    review: s.review,
    createdAt: now,
    updatedAt: now,
  }));

  return {
    version: 1,
    trip: {
      id: tripId,
      title: "Bangkok",
      startDate: dates[0],
      endDate: dates[dates.length - 1],
      timeZone: "Asia/Bangkok",
      currency: "THB",
      createdAt: now,
      updatedAt: now,
    },
    days,
    items,
    places,
    media: [],
    note: {
      body: [
        "FOOD",
        "No fish sauce: mai sai nam pla",
        "Not spicy: mai phet",
        "Less sweet: wan noi",
        "",
        "PHRASES",
        "Hello / thank you: sawasdee ka / khop khun ka",
        "How much?: tao rai ka",
        "",
        "EMERGENCY",
        "Tourist Police: 1155",
        "Ambulance: 1669",
        "",
        "HOTEL",
        "Pratunam, near CentralWorld. Show the driver the hotel card in the wallet.",
      ].join("\n"),
      attachments: [],
    },
    checklists: {
      documents: [
        { id: uid(), text: "Passport (6+ months left)", done: true, due: "2031-04-18" },
        { id: uid(), text: "Thailand entry: visa exemption checked", done: true, note: "Check the official Thai e-visa site before booking." },
        { id: uid(), text: "Travel insurance", done: true, due: "2026-12-11" },
        { id: uid(), text: "Flight e-tickets saved offline", done: true },
        { id: uid(), text: "Hotel booking confirmation", done: true },
        { id: uid(), text: "Cruise booking: confirm pier and time", done: false, due: "2026-12-08" },
      ],
      packing: [
        { id: uid(), text: "Swimsuit and quick-dry towel", done: true },
        { id: uid(), text: "Shoulder cover for temples", done: true },
        { id: uid(), text: "Power bank and plug adapter", done: true },
        { id: uid(), text: "Sunscreen and mosquito spray", done: false },
      ],
      gifts: [
        { id: uid(), text: "ChaTraMue tea mix for Mum", done: true },
        { id: uid(), text: "Elephant pants for the cousins", done: false },
        { id: uid(), text: "Dried mango", done: false },
      ],
    },
    extras: [
      { id: uid(), dayId: days[1].id, label: "Mango sticky rice", amount: 100 },
      { id: uid(), dayId: days[7].id, label: "Taxi to the pier", amount: 140 },
    ],
  };
}
