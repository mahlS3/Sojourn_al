/**
 * Sample trips for the test copy (Mahlet, 22 Dec: "seed some ... that will be our test user").
 * The test copy shares the live site's database, so nothing here is ever backed up: the trips live
 * only on this phone, and the backup skips them (see isSampleRecord in sync.ts).
 */
import { db, patch, save, uuid } from "./db";
import { importPhotos } from "./media";
import { addItem, addPlace, createTrip, OWNER } from "./trip";
import type { Base, ItemType, Trip } from "./types";
import { PHOTOS } from "./photos";

const KEY = "sj-sample-trips";

export function sampleTripIds(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}
function remember(ids: string[]) {
  localStorage.setItem(KEY, JSON.stringify([...new Set([...sampleTripIds(), ...ids])]));
}

/** True for a sample trip or anything that belongs to one: never sent to the backup. */
export function isSampleRecord(table: string, data: Partial<Base> & { tripId?: string | null; id?: string }): boolean {
  const ids = sampleTripIds();
  if (!ids.size) return false;
  if (table === "trips" || table === "pinnedNotes") return !!data.id && ids.has(data.id);
  return !!data.tripId && ids.has(data.tripId);
}

/** Only on test copies and on the build box, never on the live site. */
export function isTestCopy(): boolean {
  if (typeof location === "undefined") return false;
  const h = location.hostname;
  // Vercel previews only. sojournal-solo-ventures.vercel.app is a production domain, so it is left out.
  if (h === "sojournal-solo-ventures.vercel.app") return false;
  return h === "localhost" || h === "127.0.0.1" || h.endsWith("-solo-ventures.vercel.app");
}

type Idea = { t: string; type: ItemType; tags?: string[]; day?: number; place?: string; note?: string };
type Plan = {
  title: string;
  country: string;
  code: string;
  photo: number; // index into the welcome photos
  start?: string;
  end?: string;
  zone: string;
  currency: string;
  budget?: number;
  favourite?: boolean;
  categories?: string[];
  ideas: Idea[];
  costs?: { note: string; amount: number; category: "stay" | "food" | "transport" | "activities" | "shopping" | "other" }[];
  journal?: { title: string; words: string; note: string }[];
};

const PLANS: Plan[] = [
  {
    title: "Sri Lanka by train",
    country: "Sri Lanka",
    code: "LK",
    photo: 5,
    zone: "Asia/Colombo",
    currency: "LKR",
    favourite: true,
    categories: ["food", "activities", "stays", "spots", "nature"],
    ideas: [
      { t: "Kandy to Ella scenic train", type: "activity", day: 2, place: "Kandy station", note: "Book the observation car early." },
      { t: "Nine Arches Bridge at sunrise", type: "place", day: 3, place: "Ella" },
      { t: "Hoppers at a roadside stall", type: "food", day: 1, place: "Colombo" },
      { t: "Ceylon tea at a hill-country café", type: "food", tags: ["cafe"], day: 3, place: "Nuwara Eliya" },
      { t: "Treehouse stay near Ella Rock", type: "stay", day: 3, place: "Ella" },
      { t: "Horton Plains walk", type: "activity", tags: ["nature"], day: 4, place: "Horton Plains" },
    ],
  },
  {
    title: "Maldives someday",
    country: "Maldives",
    code: "MV",
    photo: 2,
    zone: "Indian/Maldives",
    currency: "USD",
    ideas: [
      { t: "Snorkel the house reef", type: "activity", place: "Maafushi" },
      { t: "Overwater villa for one night", type: "stay", place: "South Ari Atoll" },
      { t: "Sandbank picnic", type: "place", place: "Maafushi" },
      { t: "Fresh tuna curry", type: "food", place: "Malé" },
    ],
  },
  {
    title: "Swiss Alps road trip",
    country: "Switzerland",
    code: "CH",
    photo: 4,
    zone: "Europe/Zurich",
    currency: "CHF",
    ideas: [
      { t: "Drive the Furka Pass", type: "activity", day: 2, place: "Furka Pass" },
      { t: "Lake Oeschinen hike", type: "activity", tags: ["nature"], day: 3, place: "Kandersteg" },
      { t: "Cheese fondue in Zermatt", type: "food", day: 4, place: "Zermatt" },
      { t: "Chalet guesthouse", type: "stay", day: 3, place: "Lauterbrunnen" },
      { t: "Lauterbrunnen valley viewpoint", type: "place", day: 3, place: "Lauterbrunnen" },
    ],
  },
  {
    title: "Goa sunsets",
    country: "India",
    code: "IN",
    photo: 0,
    zone: "Asia/Kolkata",
    currency: "INR",
    ideas: [
      { t: "Palolem beach at golden hour", type: "place", place: "Palolem" },
      { t: "Fish thali by the sea", type: "food", place: "Agonda" },
      { t: "Saturday night market", type: "activity", tags: ["markets"], place: "Arpora" },
    ],
  },
  {
    title: "Bangkok markets",
    country: "Bangkok",
    code: "TH",
    photo: 1,
    start: "2026-10-04",
    end: "2026-10-09",
    zone: "Asia/Bangkok",
    currency: "THB",
    budget: 30000,
    favourite: true,
    ideas: [
      { t: "Maeklong railway market", type: "place", day: 2, place: "Maeklong" },
      { t: "Boat noodles at Victory Monument", type: "food", day: 1, place: "Victory Monument" },
      { t: "Mango sticky rice", type: "food", day: 3, place: "Thonglor" },
      { t: "Riverside hotel", type: "stay", day: 1, place: "Chao Phraya" },
      { t: "Wat Arun at dusk", type: "place", day: 4, place: "Wat Arun" },
      { t: "Thai cooking class", type: "activity", day: 3, place: "Silom" },
    ],
    costs: [
      { note: "Riverside hotel, 5 nights", amount: 14500, category: "stay" },
      { note: "Street food and markets", amount: 3200, category: "food" },
      { note: "Cooking class", amount: 1800, category: "activities" },
      { note: "Boats and BTS", amount: 900, category: "transport" },
    ],
    journal: [
      { title: "Trains through the market", words: "loud, bright, close", note: "The awnings fold back seconds before the train comes through." },
      { title: "Cooking class", words: "basil, chilli, laughter", note: "Made green curry from scratch and ate far too much." },
    ],
  },
  {
    title: "Lisbon weekend",
    country: "Lisbon",
    code: "PT",
    photo: 3,
    start: "2026-06-12",
    end: "2026-06-15",
    zone: "Europe/Lisbon",
    currency: "EUR",
    budget: 700,
    ideas: [
      { t: "Pastéis de nata in Belém", type: "food", day: 1, place: "Belém" },
      { t: "Tram 28 through Alfama", type: "activity", day: 2, place: "Alfama" },
      { t: "Miradouro da Senhora do Monte", type: "place", day: 2, place: "Graça" },
      { t: "Guesthouse in Príncipe Real", type: "stay", day: 1, place: "Príncipe Real" },
    ],
    costs: [
      { note: "Guesthouse, 3 nights", amount: 360, category: "stay" },
      { note: "Food and coffee", amount: 140, category: "food" },
      { note: "Tram day pass", amount: 11, category: "transport" },
    ],
    journal: [{ title: "Miradouro at golden hour", words: "tiles, wind, gold", note: "Whole city turned orange from up here." }],
  },
];

/** A cover picture: the welcome photo if the phone can reach it, else a soft drawn landscape. */
async function coverFile(index: number, name: string): Promise<File> {
  const p = PHOTOS[index % PHOTOS.length];
  try {
    const res = await fetch(`https://images.unsplash.com/${p.id}?w=1200&q=75&auto=format&fit=crop`);
    if (res.ok) return new File([await res.blob()], `${name}.jpg`, { type: "image/jpeg" });
  } catch {
    /* offline or blocked: draw one */
  }
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 1200;
  const g = c.getContext("2d")!;
  const hue = (index * 53) % 360;
  const sky = g.createLinearGradient(0, 0, 0, 1200);
  sky.addColorStop(0, `hsl(${hue} 45% 78%)`);
  sky.addColorStop(1, `hsl(${(hue + 40) % 360} 35% 45%)`);
  g.fillStyle = sky;
  g.fillRect(0, 0, 900, 1200);
  g.fillStyle = `hsl(${(hue + 90) % 360} 25% 30%)`;
  g.beginPath();
  g.moveTo(0, 900);
  g.quadraticCurveTo(300, 650, 520, 820);
  g.quadraticCurveTo(720, 960, 900, 760);
  g.lineTo(900, 1200);
  g.lineTo(0, 1200);
  g.fill();
  const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/jpeg", 0.85));
  return new File([blob], `${name}.jpg`, { type: "image/jpeg" });
}

/** Adds the six sample trips to this phone (4 bucket lists, 2 past trips). Returns how many. */
export async function loadSampleTrips(): Promise<number> {
  const made: string[] = [];
  for (const plan of PLANS) {
    const trip: Trip = await createTrip({
      title: plan.title,
      startDate: plan.start ?? "",
      endDate: plan.end ?? "",
      timeZone: plan.zone,
      currency: plan.currency,
      destination: { name: plan.country, lat: 0, lng: 0, country: plan.country, countryCode: plan.code },
    });
    made.push(trip.id);
    remember([trip.id]); // before anything else is saved, so none of it goes to the backup
    await patch("trips", trip.id, {
      ...(plan.categories ? { categories: plan.categories } : {}),
      ...(plan.favourite ? { favourite: true } : {}),
      ...(plan.budget ? { budget: plan.budget, trackSpending: true } : {}),
    });
    const days = plan.start ? (await db().days.where("tripId").equals(trip.id).sortBy("date")) : [];
    for (const idea of plan.ideas) {
      const place = idea.place ? await addPlace(trip.id, { name: idea.place }) : null;
      const day = idea.day && days.length ? days[Math.min(idea.day, days.length) - 1] : null;
      const item = await addItem(trip.id, day?.id ?? null, {
        title: idea.t,
        type: idea.type,
        placeId: place?.id ?? null,
        note: idea.note ?? "",
        ...(idea.tags ? { tags: idea.tags } : {}),
      });
      if (!plan.start && idea.day) await patch("items", item.id, { roughDay: idea.day });
    }
    for (const [i, cost] of (plan.costs ?? []).entries()) {
      await save("costs", {
        id: uuid(),
        tripId: trip.id,
        dayId: days[Math.min(i, days.length - 1)]?.id ?? null,
        itemId: null,
        payerId: OWNER,
        plannedAmount: cost.amount,
        actualAmount: cost.amount,
        currency: plan.currency,
        note: cost.note,
        rateToTrip: 1,
        spentOn: days[Math.min(i, days.length - 1)]?.date ?? null,
        category: cost.category,
      });
    }
    for (const [i, entry] of (plan.journal ?? []).entries()) {
      const d = days[Math.min(i + 1, days.length - 1)];
      if (d) await patch("days", d.id, { title: entry.title, threeWords: entry.words, note: entry.note });
    }
    const sum = await importPhotos(trip, [await coverFile(plan.photo, plan.title)]);
    if (sum.mediaIds[0]) await patch("trips", trip.id, { coverMediaId: sum.mediaIds[0] });
  }
  // The sample trips never back up, so drop their changes from the waiting list.
  const ids = new Set(made);
  const d = db();
  for (const row of await d.outbox.toArray()) {
    const data = (await d.table(row.table).get(row.recordId)) as (Base & { tripId?: string }) | undefined;
    if (data && (ids.has(data.id) || (data.tripId && ids.has(data.tripId)))) await d.outbox.delete(row.seq!);
  }
  return made.length;
}

/** Takes the sample trips off this phone again. */
export async function removeSampleTrips(): Promise<number> {
  const ids = [...sampleTripIds()];
  const d = db();
  for (const id of ids) {
    for (const t of ["items", "places", "costs", "days", "media", "mediaLinks"] as const) {
      const table = d.table(t);
      const rows = (await table.toArray()) as (Base & { tripId?: string })[];
      for (const r of rows) if (r.tripId === id) await table.delete(r.id);
    }
    await d.table("pinnedNotes").delete(id);
    await d.trips.delete(id);
  }
  localStorage.removeItem(KEY);
  return ids.length;
}
