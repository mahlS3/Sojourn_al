/**
 * Reading OpenStreetMap opening hours ("Mo-Fr 10:00-17:00; Sa 10:00-14:00") with opening_hours.js,
 * the library OpenStreetMap's own tools use. It is loaded only when a stop shows hours, as its own
 * file and unchanged (it is LGPL-3.0). Times are wall-clock times in the trip's place.
 */
import type OpeningHours from "opening_hours";

export type OH = InstanceType<typeof OpeningHours>;

export async function parseHours(value: string | null | undefined, countryCode?: string | null): Promise<OH | null> {
  if (!value) return null;
  try {
    const { default: Ctor } = await import("opening_hours");
    const nominatim = countryCode ? { lat: 0, lon: 0, address: { country_code: countryCode.toLowerCase(), state: "" } } : null;
    // Holidays need a country; without one, parse with "PH" ignored rather than fail.
    return new Ctor(value, nominatim as never, { mode: 0, tag_key: "opening_hours", map_value: true, warnings_severity: 0, locale: "en" } as never);
  } catch {
    return null;
  }
}

const pad = (n: number) => String(n).padStart(2, "0");
const hm = (d: Date, dayStart: Date) => (d.getTime() - dayStart.getTime() >= 86400_000 ? "24:00" : `${pad(d.getHours())}:${pad(d.getMinutes())}`);

function at(date: string, time = "00:00") {
  const [y, m, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  return new Date(y, m - 1, d, h || 0, mi || 0);
}

export type Span = { from: string; to: string };

/** Open spans on one day ("2026-10-05"). */
export function daySpans(oh: OH, date: string): Span[] {
  const start = at(date);
  const end = new Date(start.getTime() + 86400_000);
  return oh
    .getOpenIntervals(start, end)
    .filter(([, , unknown]) => !unknown)
    .map(([f, t]) => ({ from: hm(f, start), to: hm(t, start) }));
}

export const spanText = (s: Span[]) => (s.length === 1 && s[0].from === "00:00" && s[0].to === "24:00" ? "Open all day" : s.map((x) => `${x.from} – ${x.to}`).join(", "));

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** The week around `date`, Monday first, as rows for a small table. */
export function weekRows(oh: OH, date: string): { day: string; text: string; isDay: boolean }[] {
  const d = at(date);
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return WEEK.map((day, i) => {
    const x = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const iso = `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
    const s = daySpans(oh, iso);
    return { day, text: s.length ? spanText(s).replace("Open all day", "All day") : "Closed", isDay: iso === date };
  });
}

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const fromMin = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

export type Visit =
  | { state: "open"; spans: Span[]; until: string }
  | { state: "closed"; spans: Span[]; reason: "closed_day" | "after" | "before" | "gap"; suggest: string | null; closesAt: string | null; opensAt: string | null }
  | { state: "unknown"; spans: Span[] };

/**
 * Is the place open at the planned time? If not, says why and suggests a time that day:
 * two hours before it closes (or when it opens, if the day is short), or when it opens.
 */
export function checkVisit(oh: OH, date: string, time: string | null): Visit {
  const spans = daySpans(oh, date);
  if (!time) return spans.length ? { state: "unknown", spans } : { state: "closed", spans, reason: "closed_day", suggest: null, closesAt: null, opensAt: null };
  const t = toMin(time);
  const inSpan = spans.find((s) => t >= toMin(s.from) && t < toMin(s.to));
  if (inSpan) return { state: "open", spans, until: inSpan.to };
  if (!spans.length) return { state: "closed", spans, reason: "closed_day", suggest: null, closesAt: null, opensAt: null };
  const first = spans[0];
  const last = spans[spans.length - 1];
  if (t < toMin(first.from)) return { state: "closed", spans, reason: "before", suggest: first.from, closesAt: null, opensAt: first.from };
  const before = [...spans].reverse().find((s) => toMin(s.to) <= t) ?? last;
  const latest = Math.max(toMin(before.from), Math.floor((toMin(before.to) - 120) / 60) * 60);
  const reason = t >= toMin(last.to) ? "after" : "gap";
  const next = spans.find((s) => toMin(s.from) > t);
  return { state: "closed", spans, reason, suggest: fromMin(latest), closesAt: before.to, opensAt: next?.from ?? null };
}
