/** Small date helpers. Dates are "YYYY-MM-DD" strings in the trip's own time zone. */

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Every date from start to end, inclusive. */
export function datesBetween(start: string, end: string): string[] {
  const out: string[] = [];
  const d = new Date(`${start}T12:00:00Z`);
  const last = new Date(`${end}T12:00:00Z`);
  for (let i = 0; d <= last && i < 400; i++) {
    out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "Tue 8 Dec" */
export function shortDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/** "8 Dec 2026" */
export function longDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Today's date in a given time zone. */
export function todayIn(timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

/** The zone's offset from UTC in minutes on a given date, e.g. Asia/Bangkok → 420. */
export function zoneOffsetMinutes(timeZone: string, date: string): number {
  try {
    const at = new Date(`${date}T12:00:00Z`);
    const part = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
      .formatToParts(at)
      .find((p) => p.type === "timeZoneName")?.value;
    return parseOffset(part?.replace("GMT", "") || "+00:00") ?? 0;
  } catch {
    return 0;
  }
}

/** "+07:00" / "-0330" / "Z" → minutes */
export function parseOffset(s: string): number | null {
  if (!s) return null;
  if (s === "Z" || s === "") return 0;
  const m = /^([+-])(\d{1,2}):?(\d{2})?$/.exec(s.trim());
  if (!m) return null;
  const mins = Number(m[2]) * 60 + Number(m[3] ?? 0);
  return m[1] === "-" ? -mins : mins;
}

/**
 * Moves a wall-clock date and time written with one offset into another zone's wall clock.
 * Used when a phone stayed on home time: its photo says 16:27 +03:00, the trip is +07:00, so 20:27.
 */
export function shiftWallClock(date: string, time: string, fromOffsetMin: number, toOffsetMin: number): { date: string; time: string } {
  const [h, m, s] = time.split(":").map(Number);
  const utc = Date.UTC(+date.slice(0, 4), +date.slice(5, 7) - 1, +date.slice(8, 10), h, m, s || 0) - fromOffsetMin * 60_000;
  const local = new Date(utc + toOffsetMin * 60_000);
  const iso = local.toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 19) };
}

export function hhmm(time?: string | null): string {
  return time ? time.slice(0, 5) : "";
}

/** Minutes since midnight for sorting; untimed things sort last. */
export function minutesOf(time?: string | null): number {
  if (!time) return 24 * 60 + 1;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function money(n: number | undefined, currency: string): string {
  if (n == null || Number.isNaN(n)) return "";
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  } catch {
    return `${n} ${currency}`;
  }
}

export const COMMON_ZONES = [
  "Asia/Bangkok",
  "Africa/Addis_Ababa",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Singapore",
  "Asia/Dubai",
  "Australia/Sydney",
  "UTC",
];
