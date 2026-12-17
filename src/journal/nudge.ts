/**
 * "You're near something you saved": off by default. Turning it on asks the
 * browser for location and notifications, and explains why first. Location is
 * only read while the app is open, is compared on this phone and is never sent
 * or stored. Each place nudges at most once a day.
 */
import { db } from "./db";
import { nearbySpots, type Spot } from "./geo";

const ON = "nudge:on";
const SEEN = "nudge:seen";
const RADIUS_M = 400;

export async function nudgeIsOn(): Promise<boolean> {
  return !!(await db().meta.get(ON))?.value;
}

export function nudgeSupported() {
  return typeof window !== "undefined" && "geolocation" in navigator && "Notification" in window;
}

/** Asks for both permissions. Returns a plain reason when it can't be turned on. */
export async function turnNudgeOn(): Promise<string | null> {
  if (!nudgeSupported()) return "This browser can't do location nudges.";
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return "Notifications are off for Sojournal, so the nudge can't show.";
  const pos = await new Promise<GeolocationPosition | null>((ok) =>
    navigator.geolocation.getCurrentPosition(ok, () => ok(null), { timeout: 15000, maximumAge: 60000 }),
  );
  if (!pos) return "Location is off for Sojournal, so it can't tell when you're near a saved place.";
  await db().meta.put({ key: ON, value: true });
  startNudgeWatch();
  return null;
}

export async function turnNudgeOff() {
  await db().meta.put({ key: ON, value: false });
  stopNudgeWatch();
}

async function savedSpots(): Promise<(Spot & { itemId: string | null })[]> {
  const d = db();
  const [places, items, trips] = await Promise.all([d.places.toArray(), d.items.toArray(), d.trips.toArray()]);
  const liveTrips = new Set(trips.filter((t) => !t.deleted).map((t) => t.id));
  return places
    .filter((p) => !p.deleted && p.lat != null && p.lng != null && (!p.tripId || liveTrips.has(p.tripId)))
    .map((p) => {
      const it = items.find((i) => !i.deleted && i.placeId === p.id && !i.doneAt && i.status !== "done" && i.status !== "skipped");
      return { id: p.id, name: p.name, lat: p.lat!, lng: p.lng!, tripId: p.tripId, itemId: it?.id ?? null };
    })
    .filter((s) => s.itemId);
}

let watchId: number | null = null;

export async function startNudgeWatch() {
  if (!nudgeSupported() || watchId != null || !(await nudgeIsOn())) return;
  if (Notification.permission !== "granted") return;
  watchId = navigator.geolocation.watchPosition(
    (pos) => void check({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
    () => {},
    { maximumAge: 120000, timeout: 30000 },
  );
}

export function stopNudgeWatch() {
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
  watchId = null;
}

async function check(here: { lat: number; lng: number }) {
  const spots = await savedSpots();
  const near = nearbySpots(spots, here, RADIUS_M);
  if (!near.length) return;
  const today = new Date().toISOString().slice(0, 10);
  const seen = ((await db().meta.get(SEEN))?.value as Record<string, string> | undefined) ?? {};
  const fresh = near.find((n) => seen[n.spot.id] !== today);
  if (!fresh) return;
  seen[fresh.spot.id] = today;
  await db().meta.put({ key: SEEN, value: seen });
  const s = fresh.spot as Spot & { itemId: string | null };
  const body = `${s.name} is about ${fresh.metres} m away. Want to go?`;
  const url = `/app#/t/${s.tripId}/i/${s.itemId}`;
  const reg = await navigator.serviceWorker?.getRegistration?.().catch(() => undefined);
  if (reg) await reg.showNotification("You're near something you saved", { body, tag: `near-${s.id}`, data: { url } });
  else new Notification("You're near something you saved", { body, tag: `near-${s.id}` }).onclick = () => { window.location.hash = `#/t/${s.tripId}/i/${s.itemId}`; };
}
