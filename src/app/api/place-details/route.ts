/**
 * Opening hours, website and phone for a saved place, from OpenStreetMap (free, no key) through
 * the public Overpass API. Following its usage policy: answers are cached for two weeks, calls go
 * one at a time at most once a second, and requests carry the app's own user agent. Only the
 * place's name and position are sent, never who is asking.
 */
import { cached, UA } from "@/lib/cache";
import { pickDetails, type OsmElement } from "@/lib/osm-details";
import { json } from "@/lib/session";

let last = 0;
let chain: Promise<unknown> = Promise.resolve();
/** One upstream call at a time, at least a second apart. */
function politely<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const wait = last + 1100 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    return fn();
  });
  chain = run.catch(() => {});
  return run;
}

async function overpass(lat: number, lng: number): Promise<OsmElement[]> {
  const q = `[out:json][timeout:12];nwr(around:120,${lat},${lng})["name"];out tags center 60;`;
  const res = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "user-agent": UA, "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: `data=${encodeURIComponent(q)}`,
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`overpass ${res.status}`);
  const data = (await res.json()) as { elements?: OsmElement[] };
  return data.elements ?? [];
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const lat = Number(url.searchParams.get("lat"));
  const lng = Number(url.searchParams.get("lng"));
  const name = (url.searchParams.get("name") ?? "").trim().slice(0, 120);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || !name) {
    return json({ error: "bad request" }, 400);
  }
  // Round to about 10 m so nearby repeats share one cached answer.
  const key = `pd:${lat.toFixed(4)},${lng.toFixed(4)}:${name.toLowerCase()}`;
  try {
    const details = await cached(key, 14 * 86400_000, async () => pickDetails(name, lat, lng, await politely(() => overpass(lat, lng))));
    return json({ details, source: "OpenStreetMap" }, 200);
  } catch (e) {
    console.warn("place details failed", e instanceof Error ? e.message : e);
    return json({ details: null, error: "unavailable" }, 502);
  }
}
