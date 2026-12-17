/**
 * Time helpers. The app keeps wall-clock times in the trip's time zone
 * ("2026-12-08T20:27") because that's how travellers think about a day.
 * Instants (UTC milliseconds) are only used to move between zones.
 */

export type WallClock = {
  y: number;
  mo: number; // 1-12
  d: number;
  h: number;
  mi: number;
  s: number;
};

const pad = (n: number, w = 2) => String(n).padStart(w, "0");

export function wallToString(w: WallClock, withSeconds = false): string {
  const base = `${pad(w.y, 4)}-${pad(w.mo)}-${pad(w.d)}T${pad(w.h)}:${pad(w.mi)}`;
  return withSeconds ? `${base}:${pad(w.s)}` : base;
}

export function wallFromString(s: string): WallClock | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
  if (!m) return null;
  return {
    y: +m[1],
    mo: +m[2],
    d: +m[3],
    h: m[4] ? +m[4] : 0,
    mi: m[5] ? +m[5] : 0,
    s: m[6] ? +m[6] : 0,
  };
}

/** Treat the wall clock as if it were UTC. */
function wallAsUtc(w: WallClock): number {
  return Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi, w.s);
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function fmt(tz: string) {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    fmtCache.set(tz, f);
  }
  return f;
}

/** The wall clock in a time zone at a given instant. */
export function instantToWall(utcMs: number, tz: string): WallClock {
  const parts = Object.fromEntries(
    fmt(tz)
      .formatToParts(new Date(utcMs))
      .map((p) => [p.type, p.value]),
  );
  return {
    y: +parts.year,
    mo: +parts.month,
    d: +parts.day,
    h: +parts.hour % 24,
    mi: +parts.minute,
    s: +parts.second,
  };
}

/** Offset of a zone from UTC, in minutes, at an instant. */
export function zoneOffsetMinutes(utcMs: number, tz: string): number {
  const w = instantToWall(utcMs, tz);
  return Math.round((wallAsUtc(w) - Math.floor(utcMs / 1000) * 1000) / 60000);
}

/** The instant at which a zone's clock reads the given wall time. */
export function wallToInstant(w: WallClock, tz: string): number {
  const guess = wallAsUtc(w);
  let off = zoneOffsetMinutes(guess, tz);
  let utc = guess - off * 60000;
  const off2 = zoneOffsetMinutes(utc, tz);
  if (off2 !== off) {
    off = off2;
    utc = guess - off * 60000;
  }
  return utc;
}

/** The instant for a wall clock with a known UTC offset ("+07:00" → 420). */
export function wallWithOffsetToInstant(w: WallClock, offsetMinutes: number): number {
  return wallAsUtc(w) - offsetMinutes * 60000;
}

export function parseOffset(s: string | undefined | null): number | null {
  if (!s) return null;
  const m = /^([+-])(\d{2}):?(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const v = +m[2] * 60 + +m[3];
  return m[1] === "-" ? -v : v;
}

/** "2026-12-01" + n days. */
export function addDays(date: string, n: number): string {
  const w = wallFromString(date)!;
  const t = new Date(Date.UTC(w.y, w.mo - 1, w.d + n));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

export function datesBetween(start: string, end: string): string[] {
  const out: string[] = [];
  let d = start;
  for (let i = 0; i < 400 && d <= end; i++) {
    out.push(d);
    d = addDays(d, 1);
  }
  return out;
}

/** Today's date in a zone. */
export function todayIn(tz: string, now = Date.now()): string {
  return wallToString(instantToWall(now, tz)).slice(0, 10);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function prettyDate(date: string, withWeekday = true): string {
  const w = wallFromString(date);
  if (!w) return date;
  const wd = new Date(Date.UTC(w.y, w.mo - 1, w.d)).getUTCDay();
  return `${withWeekday ? WEEKDAYS[wd] + " " : ""}${w.d} ${MONTHS[w.mo - 1]}`;
}

/** "20:27" from a wall string, or "" */
export function timeOf(local: string | null | undefined): string {
  if (!local || local.length < 16) return "";
  return local.slice(11, 16);
}

export function minutesOf(hhmm: string | null | undefined): number | null {
  if (!hhmm) return null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!m) return null;
  return +m[1] * 60 + +m[2];
}

/** Weekday (0 = Sunday), day of month and month index for "2026-12-01". */
export function dateParts(date: string): { wd: number; d: number; mo: number; y: number } {
  const w = wallFromString(date)!;
  return { wd: new Date(Date.UTC(w.y, w.mo - 1, w.d)).getUTCDay(), d: w.d, mo: w.mo - 1, y: w.y };
}

export const WEEKDAY_SHORT = WEEKDAYS;
export const MONTH_SHORT = MONTHS;
export const MONTH_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Whole days from a to b, counting both ends ("2026-12-01" to "2026-12-10" is 10). */
export function daysInclusive(a: string, b: string): number {
  const pa = wallFromString(a)!, pb = wallFromString(b)!;
  return Math.round((Date.UTC(pb.y, pb.mo - 1, pb.d) - Date.UTC(pa.y, pa.mo - 1, pa.d)) / 86400000) + 1;
}
