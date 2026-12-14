/**
 * Ties a photo to a plan item (section 5.2, step 5):
 *   1. GPS from the photo, matched to a planned place nearby on the same day
 *   2. Otherwise the item planned at that time (the 20:27 photo lands on the
 *      19:15–21:15 Smile Riverside cruise)
 *   3. Otherwise none
 */
import { minutesOf } from "./time";

export type MatchableItem = {
  id: string;
  startTime?: string | null; // "19:15"
  endTime?: string | null; // "21:15"
  place?: { lat?: number | null; lng?: number | null } | null;
  status?: string;
};

const SLACK_MIN = 15;
const DEFAULT_LENGTH_MIN = 120;
const NEAR_METRES = 300;

export function distanceMetres(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type MatchResult = { itemId: string; by: "gps" | "time" } | null;

export function matchItem(
  photo: { time?: string | null; lat?: number | null; lng?: number | null },
  items: MatchableItem[],
): MatchResult {
  const candidates = items.filter((i) => i.status !== "skipped");

  // 1. GPS
  if (photo.lat != null && photo.lng != null) {
    let best: { id: string; d: number } | null = null;
    for (const it of candidates) {
      const p = it.place;
      if (p?.lat == null || p?.lng == null) continue;
      const d = distanceMetres({ lat: photo.lat, lng: photo.lng }, { lat: p.lat, lng: p.lng });
      if (d <= NEAR_METRES && (!best || d < best.d)) best = { id: it.id, d };
    }
    if (best) return { itemId: best.id, by: "gps" };
  }

  // 2. Time
  const t = minutesOf(photo.time ?? null);
  if (t == null) return null;
  let best: { id: string; span: number } | null = null;
  for (const it of candidates) {
    const s = minutesOf(it.startTime ?? null);
    if (s == null) continue;
    let e = minutesOf(it.endTime ?? null) ?? s + DEFAULT_LENGTH_MIN;
    if (e < s) e += 24 * 60; // runs past midnight
    const tt = t < s - SLACK_MIN && e > 24 * 60 ? t + 24 * 60 : t;
    if (tt >= s - SLACK_MIN && tt <= e + SLACK_MIN) {
      const span = e - s;
      if (!best || span < best.span) best = { id: it.id, span };
    }
  }
  return best ? { itemId: best.id, by: "time" } : null;
}
