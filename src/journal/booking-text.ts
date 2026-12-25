/**
 * Reads a pasted confirmation email (flight, hotel, train, tour…) and fills in
 * what it can of a booking. Runs on the phone; nothing is sent anywhere. The
 * traveller checks the form before saving, so a miss costs a little typing.
 */
import type { BookingKind } from "./types";

export type BookingGuess = {
  kind: BookingKind;
  ref: string;
  provider: string;
  from: string;
  to: string;
  date: string | null;
  startTime: string | null;
  endDate: string | null;
  endTime: string | null;
  price: number | null;
  currency: string | null;
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const SYMBOL: Record<string, string> = { $: "USD", "€": "EUR", "£": "GBP", "¥": "JPY", "₹": "INR", "฿": "THB", "₩": "KRW" };

const KIND_TESTS: [BookingKind, RegExp][] = [
  ["flight", /\b(flight|airline|boarding|depart(ure)?s?|arrival|terminal|gate|baggage|e-?ticket number|pnr)\b/i],
  ["stay", /\b(hotel|hostel|guest ?house|check-?in|check-?out|nights?|room type|property|airbnb|accommodation)\b/i],
  ["train", /\b(train|rail|platform|carriage|coach \d)\b/i],
  ["ferry", /\b(ferry|boat|pier|port of)\b/i],
  ["bus", /\b(bus|coach)\b/i],
  ["car", /\b(car hire|car rental|rental car|pick-?up location|drop-?off location)\b/i],
  ["tour", /\b(tour|excursion|activity|experience|getyourguide|viator|klook)\b/i],
  ["event", /\b(concert|show|museum|admission|entry ticket|event)\b/i],
];

export function guessKind(text: string): BookingKind {
  let best: BookingKind = "other";
  let bestScore = 0;
  for (const [kind, re] of KIND_TESTS) {
    const n = (text.match(new RegExp(re.source, "gi")) ?? []).length;
    if (n > bestScore) {
      best = kind;
      bestScore = n;
    }
  }
  return best;
}

const pad = (n: number) => String(n).padStart(2, "0");

type Found = { date: string; index: number; end: number };

/** Every date in the text, in order: 2026-12-20, 20 Dec 2026, Dec 20, 2026, Sat 20 December. */
export function findDates(text: string, yearHint = new Date().getFullYear()): Found[] {
  const out: Found[] = [];
  const push = (y: number, m: number, d: number, index: number, end: number) => {
    if (m < 1 || m > 12 || d < 1 || d > 31) return;
    out.push({ date: `${y}-${pad(m)}-${pad(d)}`, index, end });
  };
  for (const m of text.matchAll(/\b(20\d\d)-(\d\d)-(\d\d)\b/g)) push(+m[1], +m[2], +m[3], m.index!, m.index! + m[0].length);
  const mon = "(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
  for (const m of text.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${mon},?(?:\\s+(20\\d\\d))?`, "gi"))) {
    push(m[3] ? +m[3] : yearHint, MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[1], m.index!, m.index! + m[0].length);
  }
  for (const m of text.matchAll(new RegExp(`\\b${mon}\\s+(\\d{1,2})(?:st|nd|rd|th)?,?(?:\\s+(20\\d\\d))?`, "gi"))) {
    push(m[3] ? +m[3] : yearHint, MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, +m[2], m.index!, m.index! + m[0].length);
  }
  return out.sort((a, b) => a.index - b.index).filter((d, i, all) => i === 0 || d.index >= all[i - 1].end);
}

/** The first time of day within a short stretch after `from`. */
function timeAfter(text: string, from: number, span = 60): string | null {
  const m = text.slice(from, from + span).match(/\b([01]?\d|2[0-3])[:.h]([0-5]\d)\s*(am|pm)?\b/i);
  if (!m) return null;
  let h = +m[1];
  if (m[3]?.toLowerCase() === "pm" && h < 12) h += 12;
  if (m[3]?.toLowerCase() === "am" && h === 12) h = 0;
  return `${pad(h)}:${m[2]}`;
}

function dateNear(text: string, label: RegExp, dates: Found[]): Found | null {
  const m = label.exec(text);
  if (!m) return null;
  return dates.find((d) => d.index >= m.index && d.index - m.index < 80) ?? null;
}

export function guessBooking(text: string, yearHint?: number): BookingGuess {
  const kind = guessKind(text);
  // A real reference has a digit or is all capitals ("XK7QPL"), unlike "Reservation confirmed".
  const ref =
    [...text.matchAll(/\b(?:confirmation|booking|reservation|record locator|pnr|reference|itinerary|order)\s*(?:number|no\.?|code|id|ref(?:erence)?)?\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{4,19})\b/gi)]
      .map((m) => m[1])
      .find((v) => /\d/.test(v) || v === v.toUpperCase()) ?? "";

  const dates = findDates(text, yearHint);
  let start: Found | null = null;
  let end: Found | null = null;
  if (kind === "stay") {
    start = dateNear(text, /check-?in|arriv/i, dates);
    end = dateNear(text, /check-?out|depart/i, dates);
  } else {
    start = dateNear(text, /depart|outbound|date|when|pick-?up/i, dates);
    end = dateNear(text, /arriv|return|drop-?off/i, dates);
  }
  start ??= dates[0] ?? null;
  if (!end && dates.length > 1) end = dates.find((d) => d.date > (start?.date ?? "")) ?? null;
  if (end && start && end.date < start.date) end = null;

  let from = "";
  let to = "";
  const iata = text.match(/\b([A-Z]{3})\s*(?:→|->|–|—|-|to)\s*([A-Z]{3})\b/);
  if (iata && kind === "flight") {
    from = iata[1];
    to = iata[2];
  } else {
    const ft = text.match(/\bfrom\s+([A-Z][\p{L} .'-]{1,40}?)\s+to\s+([A-Z][\p{L} .'-]{1,40}?)(?=[\n,.;]|\s+on\b|$)/mu);
    if (ft) {
      from = ft[1].trim();
      to = ft[2].trim();
    }
  }

  let provider = "";
  if (kind === "flight") provider = text.match(/\b(?:flight\s*(?:no\.?|number)?\s*[:#]?\s*)([A-Z0-9]{2}\s?\d{2,4})\b/i)?.[1]?.toUpperCase() ?? "";
  if (!provider) {
    const named = text.match(/^\s*(?:hotel|property|airline|operator|provider|accommodation)\s*[:\-]\s*(.+)$/im);
    if (named) provider = named[1].trim().slice(0, 60);
  }
  if (!provider) {
    // "Your reservation at Riverside Hotel is confirmed", "booking with Green Bus"
    const at = text.match(/\b(?:reservation|booking|stay|room|tour|ticket)\s+(?:at|with)\s+([A-Z0-9][^\n,.!;]{1,60}?)(?=\s+(?:is|has|was|for|on|from)\b|[\n,.!;]|$)/m);
    if (at) provider = at[1].trim();
  }

  let price: number | null = null;
  let currency: string | null = null;
  const money =
    text.match(/\b(?:total|amount paid|amount|price|grand total|paid)\b[^\n\d]{0,25}?([A-Z]{3}|[$€£¥₹฿₩])\s?([\d][\d.,\s]*\d|\d)/i) ??
    text.match(/\b(?:total|amount paid|amount|price|grand total|paid)\b[^\n\d]{0,25}?([\d][\d.,\s]*\d|\d)\s?([A-Z]{3})\b/i);
  if (money) {
    const [a, b] = /^[\d]/.test(money[1]) ? [money[2], money[1]] : [money[1], money[2]];
    currency = SYMBOL[a] ?? a.toUpperCase();
    price = parseAmount(b);
  }

  // E-tickets often list "Departure: … Bangkok (BKK)" and "Arrival: … Chiang Mai (CNX)" on their own lines.
  if (!from || !to) {
    const dep = text.match(/\b(?:depart(?:ure|s|ing)?)\b[^\n]*?([\p{L} .'-]{2,40}?)\s*\(([A-Z]{3})\)/iu);
    const arr = text.match(/\b(?:arriv(?:al|es|ing)?)\b[^\n]*?([\p{L} .'-]{2,40}?)\s*\(([A-Z]{3})\)/iu);
    if (dep && arr) {
      from = `${dep[1].trim()} (${dep[2]})`;
      to = `${arr[1].trim()} (${arr[2]})`;
    }
  }
  return {
    kind,
    ref,
    provider,
    from,
    to,
    date: start?.date ?? null,
    startTime: start ? timeAfter(text, start.end) : null,
    endDate: end?.date ?? null,
    endTime: end ? timeAfter(text, end.end) : null,
    price,
    currency,
  };
}

/** "1,234.50" or "1.234,50" or "1 234" → 1234.5 */
export function parseAmount(raw: string): number | null {
  const s = raw.replace(/\s/g, "");
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  let n: string;
  if (lastComma > lastDot && s.length - lastComma <= 3) n = s.replace(/\./g, "").replace(",", ".");
  else n = s.replace(/,/g, "");
  const v = Number(n);
  return Number.isFinite(v) ? v : null;
}
