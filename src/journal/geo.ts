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
