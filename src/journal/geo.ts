/**
 * Map helpers for Phase 1.1: clusters for the map of every saved spot, and the
 * "you're near something you saved" check. Pure functions, no network.
 */
import { distanceMetres } from "./place-match";

export type Spot = { id: string; lat: number; lng: number; name: string; tripId?: string | null };
export type Cluster = { lat: number; lng: number; spots: Spot[] };

/**
 * Groups spots into grid cells sized for the map's zoom (about 60 px on screen),
 * so a pile of saves in one city shows as one bubble with a count.
 */
export function clusterSpots(spots: Spot[], zoom: number, cellPx = 60): Cluster[] {
  const scale = 256 * 2 ** zoom;
  const cells = new Map<string, Spot[]>();
  for (const s of spots) {
    const x = ((s.lng + 180) / 360) * scale;
    const sin = Math.sin((Math.max(-85, Math.min(85, s.lat)) * Math.PI) / 180);
    const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale;
    const key = `${Math.floor(x / cellPx)}:${Math.floor(y / cellPx)}`;
    const list = cells.get(key);
    if (list) list.push(s);
    else cells.set(key, [s]);
  }
  return [...cells.values()].map((list) => ({
    lat: list.reduce((a, s) => a + s.lat, 0) / list.length,
    lng: list.reduce((a, s) => a + s.lng, 0) / list.length,
    spots: list,
  }));
}

/** Saved spots within `radiusM` of where the traveller is, nearest first. */
export function nearbySpots(spots: Spot[], here: { lat: number; lng: number }, radiusM = 500) {
  return spots
    .map((s) => ({ spot: s, metres: Math.round(distanceMetres(here, s)) }))
    .filter((x) => x.metres <= radiusM)
    .sort((a, b) => a.metres - b.metres);
}

/**
 * Orders a day's stops so nearby ones sit together (nearest-neighbour walk from
 * the first stop). Cuts backtracking without needing a routing service.
 */
export function orderByNearness<T extends { lat: number; lng: number }>(stops: T[]): T[] {
  if (stops.length < 3) return [...stops];
  const left = [...stops];
  const out = [left.shift()!];
  while (left.length) {
    const last = out[out.length - 1];
    let best = 0;
    for (let i = 1; i < left.length; i++) {
      if (distanceMetres(last, left[i]) < distanceMetres(last, left[best])) best = i;
    }
    out.push(left.splice(best, 1)[0]);
  }
  return out;
}

/**
 * Stops that sit close together, so a day can be planned area by area. Two stops share a
 * group when a chain of stops each within `withinM` links them. Groups of one are left out.
 * Each group comes in a sensible walking order, with the rough distance to walk it.
 */
export function groupNearby<T extends { lat: number; lng: number }>(stops: T[], withinM = 1200): { stops: T[]; walkM: number }[] {
  const parent = stops.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let i = 0; i < stops.length; i++)
    for (let j = i + 1; j < stops.length; j++) if (distanceMetres(stops[i], stops[j]) <= withinM) parent[find(i)] = find(j);
  const groups = new Map<number, T[]>();
  stops.forEach((s, i) => groups.set(find(i), [...(groups.get(find(i)) ?? []), s]));
  return [...groups.values()]
    .filter((g) => g.length > 1)
    .map((g) => {
      const ordered = orderByNearness(g);
      let walkM = 0;
      for (let i = 1; i < ordered.length; i++) walkM += distanceMetres(ordered[i - 1], ordered[i]);
      return { stops: ordered, walkM: Math.round(walkM) };
    })
    .sort((a, b) => b.stops.length - a.stops.length);
}

/**
 * The leg between two stops, from straight-line distance with a detour allowance
 * (streets are rarely straight). On foot under 2 km, otherwise by car or taxi.
 */
export function legBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const metres = distanceMetres(a, b) * 1.3;
  const walk = metres < 2000;
  const minutes = Math.max(1, Math.round(walk ? metres / 75 : metres / 400 + 5));
  const dist = metres < 1000 ? `${Math.max(50, Math.round(metres / 50) * 50)} m` : `${(metres / 1000).toFixed(1)} km`;
  const time = minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60 ? `${minutes % 60} min` : ""}`.trim();
  return { metres: Math.round(metres), minutes, walk, label: `${dist} · about ${time} ${walk ? "on foot" : "by car"}` };
}

/**
 * Google Maps directions through the day's stops, in the order given.
 * Google takes up to nine stops between the first and the last.
 */
export function googleMapsRoute(stops: { lat: number; lng: number }[], walking: boolean): string | null {
  if (stops.length < 2) return null;
  const ll = (s: { lat: number; lng: number }) => `${s.lat.toFixed(6)},${s.lng.toFixed(6)}`;
  const first = stops[0];
  const last = stops[stops.length - 1];
  const middle = stops.slice(1, -1).slice(0, 9);
  const q = new URLSearchParams({ api: "1", origin: ll(first), destination: ll(last), travelmode: walking ? "walking" : "driving" });
  if (middle.length) q.set("waypoints", middle.map(ll).join("|"));
  return `https://www.google.com/maps/dir/?${q.toString()}`;
}
