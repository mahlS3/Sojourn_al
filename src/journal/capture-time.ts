/**
 * Works out when a photo was taken, in the trip's own time zone.
 *
 * Order (from the build plan, section 5.2):
 *   1. EXIF DateTimeOriginal
 *   2. EXIF DateTimeDigitized / CreateDate
 *   3. A date in the file name (Samsung, WhatsApp, Pixel, screenshots)
 *   4. The file's own date is never used on its own: phones and chat apps often
 *      set it to the moment the file was saved. When it falls inside the trip it
 *      is offered as a one-tap suggestion on the undated photo ("check this").
 *   5. Nothing: the photo goes to the undated pile. Never "now".
 *
 * Time zones: an EXIF offset (OffsetTimeOriginal) wins. Without one, the clock
 * is read in the zone the camera was set to: the trip's zone by default, or the
 * home zone when the traveller says the phone stayed on home time.
 */
import {
  type WallClock,
  instantToWall,
  parseOffset,
  wallToInstant,
  wallToString,
  wallWithOffsetToInstant,
  addDays,
} from "./time";

export type CaptureSource =
  | "exif_original"
  | "exif_digitized"
  | "filename"
  | "file_date"
  | "manual"
  | "none";

export type RawExif = {
  DateTimeOriginal?: string | Date;
  DateTimeDigitized?: string | Date;
  CreateDate?: string | Date;
  OffsetTimeOriginal?: string;
  OffsetTimeDigitized?: string;
  OffsetTime?: string;
};

export type TripClock = {
  timeZone: string; // e.g. Asia/Bangkok
  homeTimeZone?: string | null; // e.g. Africa/Addis_Ababa
  startDate: string; // YYYY-MM-DD
  endDate: string;
};

export type CaptureInput = {
  exif?: RawExif | null;
  fileName?: string | null;
  lastModified?: number | null; // ms since epoch
  trip: TripClock;
  cameraClock?: "trip" | "home";
};

export type CaptureResult = {
  /** Wall clock in the trip zone, "YYYY-MM-DDTHH:mm:ss", or null when undated. */
  local: string | null;
  /** Trip-zone date, even when the time is unknown (WhatsApp names carry only a date). */
  date: string | null;
  hasTime: boolean;
  utc: number | null;
  /** Offset recorded in the photo itself, if any. */
  offsetMinutes: number | null;
  source: CaptureSource;
  needsCheck: boolean;
  /** For undated photos: the file's own date, if it falls inside the trip. */
  suggestion: string | null;
};

const UNDATED: CaptureResult = {
  local: null,
  date: null,
  hasTime: false,
  utc: null,
  offsetMinutes: null,
  source: "none",
  needsCheck: false,
  suggestion: null,
};

/** "2026:12:08 20:27:01" (EXIF) or ISO-like strings. */
export function parseExifDate(v: string | Date | undefined | null): WallClock | null {
  if (!v) return null;
  if (v instanceof Date) {
    // exifr revives dates as local-time Dates; read their wall clock back.
    if (isNaN(v.getTime())) return null;
    return {
      y: v.getFullYear(),
      mo: v.getMonth() + 1,
      d: v.getDate(),
      h: v.getHours(),
      mi: v.getMinutes(),
      s: v.getSeconds(),
    };
  }
  const m = /^(\d{4})[:\-](\d{2})[:\-](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(v.trim());
  if (!m) return null;
  const w = { y: +m[1], mo: +m[2], d: +m[3], h: +m[4], mi: +m[5], s: m[6] ? +m[6] : 0 };
  if (!validWall(w)) return null;
  return w;
}

function validWall(w: WallClock): boolean {
  return (
    w.y >= 1990 &&
    w.y <= 2100 &&
    w.mo >= 1 &&
    w.mo <= 12 &&
    w.d >= 1 &&
    w.d <= 31 &&
    w.h <= 23 &&
    w.mi <= 59 &&
    w.s <= 59 &&
    // "0000:00:00 00:00:00" and similar placeholders
    !(w.y === 1970 && w.mo === 1 && w.d === 1)
  );
}

export type FileNameDate = {
  wall: WallClock;
  hasTime: boolean;
  /** Pixel names are written in UTC. */
  utc: boolean;
};

/**
 * Dates in common phone and chat-app file names:
 *   20261208_202701.jpg        (Samsung)
 *   IMG_20261208_202701.jpg    (many Androids)
 *   PXL_20261208_132701123.jpg (Pixel, UTC)
 *   IMG-20261208-WA0012.jpg    (WhatsApp, date only)
 *   Screenshot_20261208-202701.png
 *   Screenshot 2026-12-08 at 20.27.01.png (Mac/iOS)
 *   2026-12-08 20.27.01.jpg
 */
export function dateFromFileName(name: string | null | undefined): FileNameDate | null {
  if (!name) return null;
  const base = name.split(/[\\/]/).pop() ?? name;

  const pxl = /PXL_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})/.exec(base);
  if (pxl) return build(pxl, true, true);

  const compact = /(?:^|[^\d])(\d{4})(\d{2})(\d{2})[_\-](\d{2})(\d{2})(\d{2})(?!\d{4})/.exec(base);
  if (compact) return build(compact, true, false);

  const dashed =
    /(\d{4})-(\d{2})-(\d{2})(?:[ _T]|\s+at\s+)(\d{1,2})[.:\-](\d{2})[.:\-](\d{2})/.exec(base);
  if (dashed) return build(dashed, true, false);

  const wa = /(?:IMG|VID|PTT|AUD)-(\d{4})(\d{2})(\d{2})-WA\d+/i.exec(base);
  if (wa) return build(wa, false, false);

  return null;

  function build(m: RegExpExecArray, hasTime: boolean, utc: boolean): FileNameDate | null {
    const w: WallClock = {
      y: +m[1],
      mo: +m[2],
      d: +m[3],
      h: hasTime ? +m[4] : 0,
      mi: hasTime ? +m[5] : 0,
      s: hasTime ? +m[6] : 0,
    };
    return validWall(w) ? { wall: w, hasTime, utc } : null;
  }
}

function fromInstant(
  utc: number,
  trip: TripClock,
  source: CaptureSource,
  offsetMinutes: number | null,
  needsCheck = false,
): CaptureResult {
  const local = wallToString(instantToWall(utc, trip.timeZone), true);
  return {
    local,
    date: local.slice(0, 10),
    hasTime: true,
    utc,
    offsetMinutes,
    source,
    needsCheck,
    suggestion: null,
  };
}

function cameraZone(input: CaptureInput): string {
  const { trip, cameraClock } = input;
  return cameraClock === "home" && trip.homeTimeZone ? trip.homeTimeZone : trip.timeZone;
}

export function resolveCaptureTime(input: CaptureInput): CaptureResult {
  const { exif, trip } = input;

  // 1 and 2: EXIF
  const candidates: [string | Date | undefined, string | undefined, CaptureSource][] = [
    [exif?.DateTimeOriginal, exif?.OffsetTimeOriginal ?? exif?.OffsetTime, "exif_original"],
    [
      exif?.DateTimeDigitized ?? exif?.CreateDate,
      exif?.OffsetTimeDigitized ?? exif?.OffsetTime,
      "exif_digitized",
    ],
  ];
  for (const [value, offStr, source] of candidates) {
    const wall = parseExifDate(value);
    if (!wall) continue;
    const off = parseOffset(offStr);
    const utc =
      off !== null ? wallWithOffsetToInstant(wall, off) : wallToInstant(wall, cameraZone(input));
    return fromInstant(utc, trip, source, off);
  }

  // 3: file name
  const fn = dateFromFileName(input.fileName);
  if (fn) {
    if (!fn.hasTime) {
      const date = wallToString(fn.wall).slice(0, 10);
      return { ...UNDATED, date, source: "filename" };
    }
    const utc = fn.utc
      ? Date.UTC(fn.wall.y, fn.wall.mo - 1, fn.wall.d, fn.wall.h, fn.wall.mi, fn.wall.s)
      : wallToInstant(fn.wall, cameraZone(input));
    return fromInstant(utc, trip, "filename", fn.utc ? 0 : null);
  }

  // 4 and 5: undated, with the file's own date as a suggestion when it fits the trip
  if (input.lastModified && input.lastModified > 0) {
    const r = fromInstant(input.lastModified, trip, "file_date", null, true);
    if (r.date && input.trip.startDate && input.trip.endDate && r.date >= addDays(trip.startDate, -1) && r.date <= addDays(trip.endDate, 1)) {
      return { ...UNDATED, suggestion: r.local };
    }
  }
  return { ...UNDATED };
}
