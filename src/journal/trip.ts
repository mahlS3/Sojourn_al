import { db, patch, save, uuid } from "./db";
import { datesBetween } from "./time";
import type { Item, ItemStatus, ItemType, Trip, TripDestination } from "./types";

export const OWNER = "me";

export async function createTrip(input: {
  title: string;
  startDate: string;
  endDate: string;
  timeZone: string;
  homeTimeZone?: string | null;
  currency?: string;
  destination?: TripDestination | null;
}): Promise<Trip> {
  const tripId = uuid();
  const trip = await save("trips", {
    id: tripId,
    title: input.title.trim() || "Untitled trip",
    startDate: input.startDate,
    endDate: input.endDate,
    timeZone: input.timeZone,
    homeTimeZone: input.homeTimeZone ?? null,
    currency: input.currency ?? "USD",
    coverMediaId: null,
    visibility: "private",
    ...(input.destination ? { destination: input.destination } : {}),
  });
  await syncDays(trip);
  await save("pinnedNotes", { id: tripId, tripId, body: "", attachmentIds: [] });
  askForPersistentStorage();
  return trip;
}

/** A trip saved with no dates yet: a place to collect saves and ideas for "someday". */
export function isBucketList(trip: Pick<Trip, "startDate" | "endDate">): boolean {
  return !trip.startDate || !trip.endDate;
}

/**
 * Gives a bucket-list trip its dates (or changes a dated trip's dates).
 * Ideas with a rough day number move onto that day of the real trip.
 */
export async function setTripDates(trip: Trip, start: string, end: string): Promise<Trip | null> {
  const next = await patch("trips", trip.id, { startDate: start, endDate: end });
  if (!next) return null;
  await syncDays(next);
  const days = (await db().days.where("tripId").equals(trip.id).toArray())
    .filter((d) => !d.deleted && d.date >= start && d.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date));
  const items = (await db().items.where("tripId").equals(trip.id).toArray()).filter(
    (i) => !i.deleted && !i.dayId && i.roughDay,
  );
  for (const it of items) {
    const day = days[(it.roughDay ?? 0) - 1];
    if (day) await patch("items", it.id, { dayId: day.id, status: it.status === "idea" ? "planned" : it.status });
  }
  const { placeBookingsOnDays } = await import("./bookings");
  await placeBookingsOnDays(trip.id);
  return next;
}

/** Makes sure there is one Day per date of the trip (after creating or editing dates). */
export async function syncDays(trip: Trip) {
  if (isBucketList(trip)) return;
  const existing = await db().days.where("tripId").equals(trip.id).toArray();
  const have = new Set(existing.filter((d) => !d.deleted).map((d) => d.date));
  for (const date of datesBetween(trip.startDate, trip.endDate)) {
    if (!have.has(date)) {
      await save("days", { id: uuid(), tripId: trip.id, date, title: "", note: "", threeWords: "" });
    }
  }
}

/** Ask the browser not to evict trip data (section 5.1). Safe to call often. */
export async function askForPersistentStorage(): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.storage?.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch {
    /* ignore */
  }
  return false;
}

export function guessTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export async function addItem(
  tripId: string,
  dayId: string | null,
  fields: Partial<Item> & { title: string },
): Promise<Item> {
  return save("items", {
    id: uuid(),
    tripId,
    dayId,
    type: fields.type ?? "activity",
    title: fields.title,
    startTime: fields.startTime ?? null,
    endTime: fields.endTime ?? null,
    hardTime: fields.hardTime ?? false,
    hardTimeChecked: fields.hardTimeChecked ?? false,
    status: fields.status ?? (dayId ? "planned" : "idea"),
    placeId: fields.placeId ?? null,
    note: fields.note ?? "",
    url: fields.url ?? null,
    preview: fields.preview ?? null,
    ...(fields.tags?.length ? { tags: fields.tags } : {}),
    ...(fields.booking ? { booking: fields.booking } : {}),
    ...(fields.private ? { private: true } : {}),
    createdBy: OWNER,
  });
}

export async function addPlace(
  tripId: string | null,
  p: { name: string; lat?: number | null; lng?: number | null; googleMapsUrl?: string | null; sourceUrl?: string | null },
) {
  return save("places", {
    id: uuid(),
    tripId,
    name: p.name,
    lat: p.lat ?? null,
    lng: p.lng ?? null,
    address: null,
    googleMapsUrl: p.googleMapsUrl ?? null,
    sourceUrl: p.sourceUrl ?? null,
  });
}

// ---------------------------------------------------------------------------
// The Bangkok test trip (build plan, section 9), loaded as seed data.
// Coordinates are approximate and only there so the map has pins; edit freely.

type SeedItem = {
  t: string;
  type: ItemType;
  start?: string;
  end?: string;
  status?: ItemStatus;
  hard?: boolean;
  place?: [string, number, number] | [string];
  note?: string;
};

const BANGKOK: { date: string; title: string; items: SeedItem[] }[] = [
  {
    date: "2026-12-01",
    title: "Arrival",
    items: [
      { t: "Land and check in", type: "stay", start: "14:00" },
      { t: "Erawan Shrine", type: "place", start: "17:00", place: ["Erawan Shrine", 13.7443, 100.5404] },
      { t: "CentralWorld", type: "place", start: "18:00", place: ["CentralWorld", 13.7466, 100.5393] },
    ],
  },
  {
    date: "2026-12-02",
    title: "The river",
    items: [
      { t: "BTS tickets", type: "transport", start: "10:00" },
      { t: "Lunch at High Tide", type: "food", start: "12:30", place: ["High Tide"] },
      { t: "Song Wat Road", type: "place", start: "14:00", place: ["Song Wat Road", 13.7392, 100.5078] },
      { t: "Warehouse 30", type: "place", start: "15:30", place: ["Warehouse 30", 13.7256, 100.5148] },
      { t: "Ferry to ICONSIAM", type: "transport", start: "17:30", hard: true },
      { t: "Tourist boat", type: "transport", start: "19:30" },
    ],
  },
  {
    date: "2026-12-03",
    title: "Split up",
    items: [
      { t: "McDonald's breakfast", type: "food", start: "08:30" },
      { t: "CentralWorld shopping", type: "activity", start: "11:00" },
      { t: "Train Night Market", type: "place", start: "18:00", place: ["Train Night Market"], note: "Kimono photos, first motorcycle ride" },
      { t: "Meet up at the hotel", type: "note", start: "23:00" },
    ],
  },
  {
    date: "2026-12-04",
    title: "Wat Arun",
    items: [
      { t: "Wat Arun in traditional Thai dress", type: "place", start: "09:00", place: ["Wat Arun", 13.7437, 100.4888] },
      { t: "Old city at night", type: "activity", start: "20:00", note: "The fireworks never came." },
    ],
  },
  {
    date: "2026-12-05",
    title: "Koh Larn",
    items: [
      { t: "Ferry to Koh Larn", type: "transport", start: "09:00" },
      { t: "Beach and one more swim", type: "activity", start: "11:00", place: ["Koh Larn", 12.9188, 100.7792] },
      { t: "Last boat back", type: "transport", start: "17:00", hard: true, note: "Time nobody checked." },
      { t: "Walking Street", type: "place", start: "21:30", place: ["Walking Street, Pattaya", 12.9271, 100.8723] },
    ],
  },
  {
    date: "2026-12-06",
    title: "Back to Bangkok",
    items: [
      { t: "Walking Street in the morning", type: "place", start: "09:00" },
      { t: "Big Buddha", type: "place", start: "11:00", place: ["Big Buddha, Pattaya", 12.9142, 100.8687] },
      { t: "Bus to Bangkok", type: "transport", start: "14:00", hard: true },
      { t: "Photos outside the stadium", type: "activity", start: "18:00" },
      { t: "Train Night Market again", type: "place", start: "20:00" },
    ],
  },
  {
    date: "2026-12-07",
    title: "Lumpini",
    items: [
      { t: "Lumpini Park and a bike ride", type: "activity", start: "08:00", place: ["Lumpini Park", 13.7314, 100.5414] },
      { t: "CentralWorld", type: "place", start: "13:00" },
      { t: "Korean food", type: "food", start: "19:00" },
    ],
  },
  {
    date: "2026-12-08",
    title: "Gardens and the river",
    items: [
      { t: "Platinum", type: "place", start: "10:00", place: ["Platinum Fashion Mall", 13.7499, 100.5398] },
      { t: "Sampeng Lane", type: "place", start: "12:00", place: ["Sampeng Lane", 13.7409, 100.504] },
      { t: "Talat Noi", type: "place", start: "14:00", place: ["Talat Noi", 13.7327, 100.5134] },
      { t: "Find Si Phraya pier", type: "transport", start: "16:00", place: ["Si Phraya pier", 13.7297, 100.5144], note: "Got lost finding it." },
      { t: "ICONSIAM", type: "place", start: "17:00", end: "18:45", place: ["ICONSIAM", 13.7267, 100.5103] },
      { t: "Smile Riverside cruise", type: "activity", start: "19:15", end: "21:15", status: "needs_confirming", hard: true },
      { t: "Khao San via Soi Rambuttri", type: "place", start: "22:00", place: ["Khao San Road", 13.7589, 100.4974] },
    ],
  },
  {
    date: "2026-12-09",
    title: "Last day",
    items: [
      { t: "Shopping", type: "activity", start: "11:00" },
      { t: "ChaTraMue tea at Platinum", type: "food", start: "14:00", note: "Check the floor first." },
      { t: "Pool day", type: "activity", start: "16:00" },
    ],
  },
  {
    date: "2026-12-10",
    title: "Home",
    items: [{ t: "Flight home", type: "transport", start: "01:00", hard: true, status: "booked" }],
  },
];

export async function loadBangkokTestTrip(): Promise<Trip> {
  const trip = await createTrip({
    title: "Bangkok",
    startDate: "2026-12-01",
    endDate: "2026-12-10",
    timeZone: "Asia/Bangkok",
    homeTimeZone: "Africa/Addis_Ababa",
    currency: "THB",
  });
  const days = await db().days.where("tripId").equals(trip.id).toArray();
  const byDate = new Map(days.map((d) => [d.date, d]));
  const places = new Map<string, string>();

  for (const day of BANGKOK) {
    const d = byDate.get(day.date);
    if (!d) continue;
    await save("days", { ...d, title: day.title });
    for (const it of day.items) {
      let placeId: string | null = null;
      if (it.place) {
        const [name, lat, lng] = it.place;
        placeId = places.get(name) ?? null;
        if (!placeId) {
          placeId = (await addPlace(trip.id, { name, lat: lat ?? null, lng: lng ?? null })).id;
          places.set(name, placeId);
        }
      }
      await addItem(trip.id, d.id, {
        title: it.t,
        type: it.type,
        startTime: it.start ?? null,
        endTime: it.end ?? null,
        status: it.status ?? (day.date < "2026-12-10" ? "done" : "planned"),
        hardTime: !!it.hard,
        hardTimeChecked: false,
        placeId,
        note: it.note ?? "",
      });
    }
  }

  // Inbox: ideas that never got a day
  await addItem(trip.id, null, { title: "Rooftop bar from a TikTok save", type: "link", status: "idea" });
  await addItem(trip.id, null, { title: "Hotel we bookmarked (sold out)", type: "stay", status: "idea" });

  await save("pinnedNotes", {
    id: trip.id,
    tripId: trip.id,
    body: [
      "Food",
      "No fish sauce: mai sai nam pla",
      "Not spicy: mai phet",
      "",
      "Emergency",
      "Tourist Police: 1155",
      "Ambulance: 1669",
      "",
      "Hotel address: (add it here)",
    ].join("\n"),
    attachmentIds: [],
  });
  await addTestTripPhotos(trip);
  return trip;
}

/**
 * Mahlet's own Bangkok photos for the test trip: only the ones she already posted publicly in
 * Instagram post N° 002 (cleared by her, 26 Dec). Saved without location or camera data, and dated
 * from their file names. If they can't be fetched (no signal), the trip simply has no photos.
 */
const TEST_TRIP_PHOTOS: { file: string; item?: string; star?: boolean }[] = [
  { file: "20261202_170052.jpg", star: true }, // the river at five
  { file: "20261202_172757.jpg", item: "Warehouse 30" }, // Santas climbing the wall
  { file: "20261203_221517.jpg", star: true }, // the wall of notes, after dark
];

async function addTestTripPhotos(trip: Trip) {
  if (typeof fetch === "undefined" || typeof window === "undefined") return;
  try {
    const { importPhotos } = await import("./media");
    const items = (await db().items.where("tripId").equals(trip.id).toArray()).filter((i) => !i.deleted);
    for (const p of TEST_TRIP_PHOTOS) {
      const res = await fetch(`/test-trip/${p.file}`);
      if (!res.ok) continue;
      const file = new File([await res.blob()], p.file, { type: "image/jpeg" });
      const item = p.item ? items.find((i) => i.title === p.item) : undefined;
      const sum = await importPhotos(trip, [file], { cameraClock: "trip", itemId: item?.id ?? null });
      if (p.star) for (const id of sum.mediaIds) await patch("media", id, { starred: true });
    }
  } catch {
    // The trip works without its photos.
  }
}
