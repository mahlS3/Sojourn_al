/**
 * Quick capture (mockup 26 Dec, frame 11): press and hold the app icon for "Quick note" or "Photo
 * with a note". It saves under today's day of the trip happening now, with the time there, pinned
 * where it was taken (the photo's own GPS when it has it, else the phone's location).
 */
import { db, patch } from "./db";
import { importPhotos, setPhotoDay } from "./media";
import { prettyDate, todayIn } from "./time";
import { addItem, addPlace } from "./trip";
import type { Trip } from "./types";
import { clockIn } from "./widgets";

export const CAPTURE_MODES = ["note", "photo", "today"] as const;
export type CaptureMode = (typeof CAPTURE_MODES)[number];

/**
 * Home-screen shortcuts open /app/capture?mode=note (a manifest shortcut can't rely on a #hash).
 * This turns that address into the app's own route, or null when it isn't one.
 */
export function captureRouteFrom(pathname: string, search: string): string | null {
  if (pathname.replace(/\/+$/, "") !== "/app/capture") return null;
  const mode = new URLSearchParams(search).get("mode");
  return `capture/${(CAPTURE_MODES as readonly string[]).includes(mode ?? "") ? mode : "note"}`;
}

export type LatLng = { lat: number; lng: number };

export type CaptureResult = {
  tripId: string;
  /** The day it went under, or null when the trip has no day for today. */
  date: string | null;
  /** "17:27", the trip's local time. */
  time: string;
  pinned: boolean;
};

/** "Saved under today" and "Tue 2 Dec · 17:27 Bangkok time · pinned". */
export function captureMessage(r: CaptureResult, place: string): { title: string; line: string } {
  return {
    title: r.date ? "Saved under today" : `Saved to ${place}`,
    line: [r.date ? prettyDate(r.date) : "", `${r.time} ${place} time`, r.pinned ? "pinned" : ""].filter(Boolean).join(" · "),
  };
}

export async function saveQuickCapture(input: {
  trip: Trip;
  text: string;
  photo?: File | null;
  /** The phone's location, when allowed. */
  where?: LatLng | null;
  now?: number;
}): Promise<CaptureResult> {
  const { trip, photo } = input;
  const now = input.now ?? Date.now();
  const tz = trip.timeZone || "UTC";
  const today = todayIn(tz, now);
  const time = clockIn(tz, now);
  const day = (await db().days.where("tripId").equals(trip.id).toArray()).find((d) => !d.deleted && d.date === today) ?? null;
  const text = input.text.trim();

  // The note first, so the photo can hang on it.
  const item = text
    ? await addItem(trip.id, day?.id ?? null, {
        title: text.split("\n")[0].slice(0, 120),
        note: text.includes("\n") || text.length > 120 ? text : "",
        type: "note",
        status: day ? "done" : "idea",
        startTime: day ? time : null,
      })
    : null;

  let where: LatLng | null = input.where ?? null;
  if (photo) {
    // The importer reads the photo's own time and GPS, and files it under its day.
    const s = await importPhotos(trip, [photo], { itemId: item?.id ?? null });
    for (const id of s.mediaIds) {
      const m = await db().media.get(id);
      if (!m) continue;
      if (m.lat != null && m.lng != null) where = { lat: m.lat, lng: m.lng }; // the photo's own GPS wins
      else if (input.where) await patch("media", id, { lat: input.where.lat, lng: input.where.lng });
      // A photo the importer couldn't date goes under today, at the time it was taken (now).
      if (!m.capturedDate && day) await setPhotoDay((await db().media.get(id)) ?? m, day.id, today, `${today}T${time}`);
    }
  }

  if (item && where) {
    const place = await addPlace(trip.id, { name: "Where I wrote this", lat: where.lat, lng: where.lng });
    await patch("items", item.id, { placeId: place.id });
  }

  return { tripId: trip.id, date: day?.date ?? null, time, pinned: !!where };
}
