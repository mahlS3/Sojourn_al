/**
 * A trip shared by link, read-only. The phone builds a snapshot of what the
 * traveller chose to show, and the server keeps that copy for the link.
 * Never included: bookings, documents, money, the pinned note, reviews,
 * anything marked private, and photos kept on this phone only.
 */
import { db } from "./db";
import { isBucketList } from "./trip";
import { DEFAULT_SHARE, type ShareOptions, type Trip } from "./types";

export type SnapshotItem = {
  id: string;
  dayId: string | null;
  type: string;
  title: string;
  startTime: string | null;
  note: string | null;
  url: string | null;
  place: { name: string; lat: number | null; lng: number | null } | null;
  done: boolean;
  photoIds: string[];
};

export type TripSnapshot = {
  v: 1;
  title: string;
  destination: string | null;
  country: string | null;
  startDate: string;
  endDate: string;
  bucket: boolean;
  builtAt: number;
  days: { id: string; date: string; title: string; threeWords: string }[];
  items: SnapshotItem[];
  photos: { id: string; dayId: string | null; w: number | null; h: number | null }[];
};

const safeUrl = (u: string | null) => (u && /^https:\/\//i.test(u) ? u : null);

export async function buildSnapshot(trip: Trip, opts: ShareOptions = trip.shareOptions ?? DEFAULT_SHARE): Promise<TripSnapshot> {
  const d = db();
  const [days, items, media, links, places] = await Promise.all([
    d.days.where("tripId").equals(trip.id).toArray(),
    d.items.where("tripId").equals(trip.id).toArray(),
    d.media.where("tripId").equals(trip.id).toArray(),
    d.mediaLinks.where("tripId").equals(trip.id).toArray(),
    d.places.toArray(),
  ]);
  const placeById = new Map(places.map((p) => [p.id, p]));
  const liveDays = days.filter((x) => !x.deleted).sort((a, b) => a.date.localeCompare(b.date));
  const shownItems = items.filter((i) => !i.deleted && !i.private && !i.booking && i.type !== "booking");
  const shownPhotos = opts.photos
    ? media.filter((m) => !m.deleted && !m.private && !m.deviceOnly && m.upload === "done")
    : [];
  const photoIds = new Set(shownPhotos.map((m) => m.id));
  const itemIds = new Set(shownItems.map((i) => i.id));
  const photosOf = new Map<string, string[]>();
  for (const l of links) {
    if (l.deleted || l.targetType !== "item" || !itemIds.has(l.targetId) || !photoIds.has(l.mediaId)) continue;
    photosOf.set(l.targetId, [...(photosOf.get(l.targetId) ?? []), l.mediaId]);
  }
  return {
    v: 1,
    title: trip.title,
    destination: trip.destination?.name ?? null,
    country: trip.destination?.country ?? null,
    startDate: trip.startDate,
    endDate: trip.endDate,
    bucket: isBucketList(trip),
    builtAt: Date.now(),
    days: liveDays.map((x) => ({ id: x.id, date: x.date, title: x.title, threeWords: opts.dayWords ? x.threeWords : "" })),
    items: shownItems
      .sort((a, b) => (a.startTime ?? "99").localeCompare(b.startTime ?? "99") || a.createdAt - b.createdAt)
      .map((i) => {
        const p = i.placeId ? placeById.get(i.placeId) : undefined;
        return {
          id: i.id,
          dayId: i.dayId,
          type: i.type,
          title: i.title,
          startTime: i.startTime,
          note: opts.stopNotes && i.note ? i.note : null,
          url: safeUrl(i.url),
          place: p && !p.deleted ? { name: p.name, lat: p.lat, lng: p.lng } : null,
          done: i.status === "done" || !!i.doneAt,
          photoIds: photosOf.get(i.id) ?? [],
        };
      }),
    photos: shownPhotos.map((m) => ({ id: m.id, dayId: m.dayId, w: m.width, h: m.height })),
  };
}

/** Server-side check of a snapshot sent by a phone: right shape, sensible size, https links only. */
export function cleanSnapshot(raw: unknown): TripSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Partial<TripSnapshot>;
  if (s.v !== 1 || typeof s.title !== "string" || !Array.isArray(s.days) || !Array.isArray(s.items) || !Array.isArray(s.photos)) return null;
  if (s.items.length > 2000 || s.photos.length > 2000 || s.days.length > 400) return null;
  const str = (x: unknown, max = 500) => (typeof x === "string" ? x.slice(0, max) : "");
  const strOrNull = (x: unknown, max = 500) => (typeof x === "string" && x ? x.slice(0, max) : null);
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
  return {
    v: 1,
    title: str(s.title, 200),
    destination: strOrNull(s.destination, 200),
    country: strOrNull(s.country, 100),
    startDate: str(s.startDate, 10),
    endDate: str(s.endDate, 10),
    bucket: !!s.bucket,
    builtAt: n(s.builtAt) ?? Date.now(),
    days: s.days.map((x) => ({ id: str(x?.id, 64), date: str(x?.date, 10), title: str(x?.title, 200), threeWords: str(x?.threeWords, 100) })),
    items: s.items.map((i) => ({
      id: str(i?.id, 64),
      dayId: strOrNull(i?.dayId, 64),
      type: str(i?.type, 20),
      title: str(i?.title, 300),
      startTime: strOrNull(i?.startTime, 5),
      note: strOrNull(i?.note, 2000),
      url: safeUrl(strOrNull(i?.url, 2000)),
      place: i?.place && typeof i.place === "object" ? { name: str(i.place.name, 200), lat: n(i.place.lat), lng: n(i.place.lng) } : null,
      done: !!i?.done,
      photoIds: Array.isArray(i?.photoIds) ? i.photoIds.filter((x): x is string => typeof x === "string").slice(0, 50) : [],
    })),
    photos: s.photos.map((p) => ({ id: str(p?.id, 64), dayId: strOrNull(p?.dayId, 64), w: n(p?.w), h: n(p?.h) })),
  };
}
