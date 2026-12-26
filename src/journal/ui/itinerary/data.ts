"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../db";
import type { Day } from "../../types";

export type DayCover = {
  day: Day;
  /** The best photo of the day: a starred one first, else the first one taken. */
  cover: string | null;
  /** A few more for the highlights row. */
  more: string[];
  count: number;
  /** Place names for `more`, where a photo is tied to a place. */
  moreLabels: (string | null)[];
  /** Different places on the day's plan. */
  places: number;
  /** One of the day's notes (newest), else its three words, for the journal's sticky note. */
  note: { text: string; time: string | null } | null;
};

/** One cover photo per day, for the Highlights and Wheel layouts. Device-only photos stay out. */
export function useDayCovers(tripId: string, days: Day[]): DayCover[] | undefined {
  // updatedAt too, so a new day title or three words shows without waiting for a photo change.
  const key = days.map((d) => `${d.id}:${d.updatedAt}`).join(",");
  return useLiveQuery(async () => {
    const [allMedia, items, places] = await Promise.all([
      db().media.where("tripId").equals(tripId).toArray(),
      db().items.where("tripId").equals(tripId).toArray(),
      db().places.where("tripId").equals(tripId).toArray(),
    ]);
    const media = allMedia.filter((m) => !m.deleted && !m.deviceOnly && m.kind === "photo" && m.dayId);
    const live = items.filter((i) => !i.deleted && i.dayId);
    const placeName = new Map(places.map((p) => [p.id, p.name]));
    return days.map((day) => {
      const dayItems = live.filter((i) => i.dayId === day.id);
      const noteItem = dayItems
        .filter((i) => i.type === "note" && i.title.trim())
        .sort((a, b) => b.createdAt - a.createdAt)[0];
      const words = day.threeWords?.trim() || day.note?.trim();
      const mine = media
        .filter((m) => m.dayId === day.id)
        .sort(
          (a, b) =>
            Number(b.starred) - Number(a.starred) ||
            (a.capturedLocal ?? "").localeCompare(b.capturedLocal ?? ""),
        );
      return {
        day,
        cover: mine[0]?.id ?? null,
        more: mine.slice(1, 4).map((m) => m.id),
        moreLabels: mine.slice(1, 4).map((m) => (m.placeId ? placeName.get(m.placeId) ?? null : null)),
        count: mine.length,
        places: new Set(dayItems.filter((i) => i.placeId && i.status !== "skipped").map((i) => i.placeId)).size,
        note: noteItem
          ? { text: noteItem.title.trim(), time: noteItem.startTime }
          : words
            ? { text: words, time: null }
            : null,
      };
    });
  }, [tripId, key]);
}

/** Each saved item's star rating, for the cards in Add from saved. */
export function useRatings(tripId: string) {
  return useLiveQuery(
    async () =>
      new Map(
        (await db().reviews.where("tripId").equals(tripId).toArray())
          .filter((r) => !r.deleted && r.rating)
          .map((r) => [r.itemId, r.rating as number]),
      ),
    [tripId],
  );
}

export type ItinLayout = "sideways" | "wheel" | "highlights";
const KEY = "sj-itin-layout";

export function readLayout(ended: boolean): ItinLayout {
  if (typeof window === "undefined") return ended ? "highlights" : "sideways";
  const v = localStorage.getItem(KEY) as ItinLayout | null;
  if (v === "sideways" || v === "wheel" || (v === "highlights" && ended)) return v;
  return ended ? "highlights" : "sideways";
}

export function saveLayout(v: ItinLayout) {
  try {
    localStorage.setItem(KEY, v);
  } catch {}
}
