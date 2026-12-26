/**
 * Home widgets (mockup 26 Dec, frame 10): small cards a trip adds to the Home tab, such as a
 * countdown or the local time there. Which ones are on is kept on this phone only (meta table),
 * since they're a view setting, not trip data.
 */
import { db, uuid } from "./db";
import { daysInclusive, instantToWall, minutesOf, todayIn, zoneOffsetMinutes } from "./time";
import type { Day, Item, Trip } from "./types";

export const WIDGET_KINDS = ["countdown", "weather", "localtime", "budget", "nextup", "photo"] as const;
export type WidgetKind = (typeof WIDGET_KINDS)[number];

export type HomeWidget = { id: string; tripId: string; kind: WidgetKind; addedAt: number };

export const WIDGET_KEY = "home-widgets";

export const WIDGET_INFO: Record<WidgetKind, { title: string; line: (place: string) => string }> = {
  countdown: { title: "Countdown", line: () => "Days until the trip starts" },
  weather: { title: "Weather there", line: (p) => `Today in ${p}` },
  localtime: { title: "Local time", line: () => "The time where you're going" },
  budget: { title: "Budget left", line: () => "What's left to spend" },
  nextup: { title: "Next up", line: () => "The next stop on the itinerary" },
  photo: { title: "Photo of the day", line: () => "One of your trip photos" },
};

function isWidget(w: unknown): w is HomeWidget {
  const x = w as HomeWidget;
  return !!x && typeof x.id === "string" && typeof x.tripId === "string" && (WIDGET_KINDS as readonly string[]).includes(x.kind);
}

export async function readWidgets(): Promise<HomeWidget[]> {
  const v = (await db().meta.get(WIDGET_KEY))?.value;
  return Array.isArray(v) ? v.filter(isWidget) : [];
}

/** Adds a widget for a trip. The same kind for the same trip is only added once. */
export async function addWidget(tripId: string, kind: WidgetKind): Promise<HomeWidget> {
  const list = await readWidgets();
  const have = list.find((w) => w.tripId === tripId && w.kind === kind);
  if (have) return have;
  const w: HomeWidget = { id: uuid(), tripId, kind, addedAt: Date.now() };
  await db().meta.put({ key: WIDGET_KEY, value: [...list, w] });
  return w;
}

export async function removeWidget(id: string) {
  const list = await readWidgets();
  await db().meta.put({ key: WIDGET_KEY, value: list.filter((w) => w.id !== id) });
}

/** Days from a to b (b later is positive). */
export function daysBetween(a: string, b: string) {
  return daysInclusive(a, b) - 1;
}

/** The countdown card's big number and line: days to go, "Day 3 of 9" during, or done. */
export function countdown(trip: Pick<Trip, "startDate" | "endDate">, today: string, place: string): { big: string; line: string } {
  if (!trip.startDate || !trip.endDate) return { big: "–", line: `No dates for ${place} yet` };
  if (today < trip.startDate) {
    const n = daysBetween(today, trip.startDate);
    return { big: String(n), line: `${n === 1 ? "day" : "days"} to ${place}` };
  }
  const total = daysInclusive(trip.startDate, trip.endDate);
  if (today <= trip.endDate) {
    const n = daysInclusive(trip.startDate, today);
    return { big: String(n), line: `Day ${n} of ${total} in ${place}` };
  }
  return { big: String(total), line: `days in ${place}, all done` };
}

/** "17:27" in a zone. */
export function clockIn(tz: string, now = Date.now()) {
  const w = instantToWall(now, tz);
  return `${String(w.h).padStart(2, "0")}:${String(w.mi).padStart(2, "0")}`;
}

/** "5 h ahead of you", "2.5 h behind you", "Same time as you". */
export function zoneDiffLabel(tripTz: string, homeTz: string, now = Date.now()) {
  const diff = zoneOffsetMinutes(now, tripTz) - zoneOffsetMinutes(now, homeTz);
  if (diff === 0) return "Same time as you";
  const h = Math.abs(diff) / 60;
  const n = Number.isInteger(h) ? String(h) : h.toFixed(1).replace(/\.0$/, "");
  return `${n} h ${diff > 0 ? "ahead of" : "behind"} you`;
}

/**
 * The next stop: on today's day the first one still to come, else the first stop of the next day
 * that has any. Before the trip, its first stop. Only stops on a day count.
 */
export function nextStop(
  days: Pick<Day, "id" | "date">[],
  items: Pick<Item, "id" | "dayId" | "startTime" | "status" | "deleted" | "title">[],
  today: string,
  nowHHMM: string,
): { item: Pick<Item, "id" | "title" | "startTime">; date: string } | null {
  const byDay = new Map<string, typeof items>();
  for (const i of items) {
    if (i.deleted || !i.dayId || i.status === "skipped" || i.status === "done") continue;
    const l = byDay.get(i.dayId) ?? [];
    l.push(i);
    byDay.set(i.dayId, l);
  }
  const now = minutesOf(nowHHMM) ?? 0;
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  for (const d of sorted) {
    if (d.date < today) continue;
    const list = (byDay.get(d.id) ?? []).sort((a, b) => (minutesOf(a.startTime) ?? 9999) - (minutesOf(b.startTime) ?? 9999));
    const pick = d.date === today ? list.find((i) => i.startTime == null || (minutesOf(i.startTime) ?? 0) >= now) : list[0];
    if (pick) return { item: pick, date: d.date };
  }
  return null;
}

/** One photo a day: the same photo all day, a different one tomorrow. Starred photos first. */
export function photoOfTheDay<T extends { id: string; starred?: boolean }>(photos: T[], today: string): T | null {
  if (!photos.length) return null;
  const starred = photos.filter((p) => p.starred);
  const pool = (starred.length ? starred : photos).slice().sort((a, b) => a.id.localeCompare(b.id));
  let h = 0;
  for (const c of today) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}

/**
 * Where a quick capture goes: the trip happening now (today's day), else the trip used most
 * recently, else nothing (the screen then asks which trip).
 */
export function pickCaptureTrip<T extends Pick<Trip, "id" | "startDate" | "endDate" | "timeZone" | "updatedAt" | "deleted">>(
  trips: T[],
  now = Date.now(),
): { trip: T; today: string; happening: boolean } | null {
  const live = trips.filter((t) => !t.deleted);
  const on = live
    .filter((t) => {
      if (!t.startDate || !t.endDate) return false;
      const today = todayIn(t.timeZone || "UTC", now);
      return today >= t.startDate && today <= t.endDate;
    })
    .sort((a, b) => b.updatedAt - a.updatedAt);
  if (on[0]) return { trip: on[0], today: todayIn(on[0].timeZone || "UTC", now), happening: true };
  const recent = live.slice().sort((a, b) => b.updatedAt - a.updatedAt)[0];
  if (!recent) return null;
  return { trip: recent, today: todayIn(recent.timeZone || "UTC", now), happening: false };
}
