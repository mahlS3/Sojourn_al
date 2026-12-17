/**
 * Weather for a trip's destination (Open-Meteo, free, no key):
 *  - within the next 16 days: the forecast for those dates
 *  - further out, or a bucket list with only a month: last year's weather for
 *    the same days, as a guide to what's usual
 */
import { cached, getJson } from "@/lib/cache";
import { json } from "@/lib/session";

const DAY = 86400_000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const D = /^\d{4}-\d{2}-\d{2}$/;

type Daily = { time?: string[]; temperature_2m_max?: (number | null)[]; temperature_2m_min?: (number | null)[]; precipitation_sum?: (number | null)[] };

function summarise(d: Daily) {
  const nums = (a?: (number | null)[]) => (a ?? []).filter((x): x is number => typeof x === "number");
  const avg = (a: number[]) => (a.length ? Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 10) / 10 : null);
  const rain = nums(d.precipitation_sum);
  return {
    days: d.time?.length ?? 0,
    maxC: avg(nums(d.temperature_2m_max)),
    minC: avg(nums(d.temperature_2m_min)),
    rainyDays: rain.length ? rain.filter((x) => x >= 1).length : null,
  };
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const lat = Number(sp.get("lat"));
  const lng = Number(sp.get("lng"));
  let start = sp.get("start") ?? "";
  let end = sp.get("end") ?? "";
  const month = Number(sp.get("month")); // 1–12, for a bucket list with no dates
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return json({ error: "bad_request" }, 400);
  const now = Date.now();
  const byMonth = !(D.test(start) && D.test(end));
  if (byMonth) {
    if (!(month >= 1 && month <= 12)) return json({ error: "bad_request" }, 400);
    const y = new Date().getUTCFullYear() - 1;
    start = iso(Date.UTC(y, month - 1, 1));
    end = iso(Date.UTC(y, month, 0));
  }
  if (end < start || Date.parse(end) - Date.parse(start) > 62 * DAY) return json({ error: "bad_request" }, 400);

  const forecast = Date.parse(start) >= now - DAY && Date.parse(end) <= now + 15 * DAY;
  let qs = start;
  let qe = end;
  const lookBack = !forecast && Date.parse(start) > now - 5 * DAY;
  if (lookBack) {
    // Future dates beyond the forecast: use the same days a year earlier.
    const back = (s: string) => iso(Date.UTC(Number(s.slice(0, 4)) - 1, Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10))));
    qs = back(start);
    qe = back(end);
  }
  const ll = `latitude=${lat.toFixed(3)}&longitude=${lng.toFixed(3)}`;
  const daily = "daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto";
  const url = forecast
    ? `https://api.open-meteo.com/v1/forecast?${ll}&${daily}&start_date=${qs}&end_date=${qe}`
    : `https://archive-api.open-meteo.com/v1/archive?${ll}&${daily}&start_date=${qs}&end_date=${qe}`;
  try {
    const out = await cached(`wx:${url}`, forecast ? 3 * 3600_000 : 30 * DAY, async () => summarise(((await getJson(url, 9000)) as { daily?: Daily }).daily ?? {}));
    return json({
      ...out,
      kind: forecast ? "forecast" : lookBack || byMonth ? "last_year" : "past",
      from: qs,
      to: qe,
      checkedOn: iso(now),
      source: "Open-Meteo",
    });
  } catch {
    return json({ error: "unavailable" }, 502);
  }
}
