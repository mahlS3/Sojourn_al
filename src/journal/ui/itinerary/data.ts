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
};

/** One cover photo per day, for the Highlights and Wheel layouts. Device-only photos stay out. */
export function useDayCovers(tripId: string, days: Day[]): DayCover[] | undefined {
  const key = days.map((d) => d.id).join(",");
  return useLiveQuery(async () => {
    const media = (await db().media.where("tripId").equals(tripId).toArray()).filter(
      (m) => !m.deleted && !m.deviceOnly && m.kind === "photo" && m.dayId,
    );
    return days.map((day) => {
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
        count: mine.length,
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
