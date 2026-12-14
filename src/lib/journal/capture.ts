import { dateFromFileName, exifDateParts, readExif } from "./exif";
import { minutesOf, parseOffset, shiftWallClock, zoneOffsetMinutes } from "./time";
import type { DateSource, Item, TripDoc } from "./types";

/** Working out when and where a photo was taken (section 5.2). No browser APIs, so it can be tested on its own. */

export interface CaptureResult {
  date: string | null;
  time: string | null;
  source: DateSource;
  check: boolean;
  tzOffset?: string;
  lat?: number;
  lng?: number;
}

export function resolveCaptureTime(
  file: { name: string; lastModified?: number },
  exif: ReturnType<typeof readExif>,
  trip: { timeZone: string; startDate: string; endDate: string },
  now = Date.now(),
): CaptureResult {
  const base = { lat: exif.lat, lng: exif.lng };
  const candidates: [string | undefined, string | undefined, DateSource][] = [
    [exif.dateTimeOriginal, exif.offsetOriginal ?? exif.offset, "exif_original"],
    [exif.dateTimeDigitized, exif.offsetDigitized ?? exif.offset, "exif_digitized"],
  ];
  for (const [raw, off, source] of candidates) {
    const parts = exifDateParts(raw);
    if (!parts) continue;
    const from = off ? parseOffset(off) : null;
    if (from != null) {
      const to = zoneOffsetMinutes(trip.timeZone, parts.date);
      const shifted = shiftWallClock(parts.date, parts.time, from, to);
      return { ...base, date: shifted.date, time: shifted.time, source, check: false, tzOffset: off };
    }
    // No offset written: the camera clock is taken as trip-local time.
    return { ...base, date: parts.date, time: parts.time, source, check: false };
  }

  const fromName = dateFromFileName(file.name);
  if (fromName) return { ...base, date: fromName.date, time: fromName.time, source: "filename", check: false };

  // The file's own date: only when it falls inside the trip and isn't simply "just now" (the moment it was picked).
  if (file.lastModified && now - file.lastModified > 10 * 60_000) {
    const off = zoneOffsetMinutes(trip.timeZone, trip.startDate);
    const local = new Date(file.lastModified + off * 60_000).toISOString();
    const date = local.slice(0, 10);
    if (date >= trip.startDate && date <= trip.endDate) {
      return { ...base, date, time: local.slice(11, 19), source: "file_date", check: true };
    }
  }
  return { ...base, date: null, time: null, source: "none", check: false };
}

/** The item planned at that moment on that day, e.g. the 20:27 photo → the 19:15–21:15 cruise. */
export function matchItem(doc: TripDoc, date: string | null, time: string | null): Item | undefined {
  if (!date || !time) return undefined;
  const day = doc.days.find((d) => d.date === date);
  if (!day) return undefined;
  const t = minutesOf(time);
  const timed = doc.items.filter((i) => i.dayId === day.id && i.start && i.status !== "skipped");
  const within = timed.filter((i) => {
    const s = minutesOf(i.start);
    const e = i.end ? minutesOf(i.end) : s + 60;
    return t >= s - 10 && t <= e + 10;
  });
  return within.sort((a, b) => minutesOf(b.start) - minutesOf(a.start))[0];
}

