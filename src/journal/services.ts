/** Calls to the app's own small services: place search, weather and currency rates. All free, no keys. */
export type PlaceHit = { name: string; area: string | null; lat: number; lng: number; country: string | null; countryCode: string | null; kind: string | null };
export type Weather = {
  days: number;
  maxC: number | null;
  minC: number | null;
  rainyDays: number | null;
  kind: "forecast" | "last_year" | "past";
  from: string;
  to: string;
  checkedOn: string;
  source: string;
};

async function getJ<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Matching places, or null when the search service didn't answer. */
export async function searchDestinations(q: string): Promise<PlaceHit[] | null> {
  if (q.trim().length < 2) return [];
  return (await getJ<{ results: PlaceHit[] }>(`/api/places?scope=destinations&q=${encodeURIComponent(q.trim())}`))?.results ?? null;
}

export async function searchPlaces(q: string): Promise<PlaceHit[] | null> {
  if (q.trim().length < 2) return [];
  return (await getJ<{ results: PlaceHit[] }>(`/api/places?q=${encodeURIComponent(q.trim())}`))?.results ?? null;
}

export function fetchWeather(p: { lat: number; lng: number; start?: string; end?: string; month?: number }) {
  const qs = new URLSearchParams({ lat: String(p.lat), lng: String(p.lng) });
  if (p.start && p.end) {
    qs.set("start", p.start);
    qs.set("end", p.end);
  } else if (p.month) qs.set("month", String(p.month));
  return getJ<Weather>(`/api/weather?${qs}`);
}

export function fetchRate(from: string, to: string, date?: string) {
  const qs = new URLSearchParams({ from, to, ...(date ? { date } : {}) });
  return getJ<{ rate: number; date: string; source: string }>(`/api/fx?${qs}`);
}

export type PlaceDetails = import("@/lib/osm-details").PlaceDetails;

/** Hours, website and phone from OpenStreetMap, kept on the phone for two weeks so the map isn't asked twice. */
export async function placeDetails(p: { id: string; name: string; lat: number | null; lng: number | null }): Promise<PlaceDetails | null | "none"> {
  if (p.lat == null || p.lng == null) return "none";
  const { db } = await import("./db");
  const key = `pd:${p.id}:${p.lat.toFixed(4)},${p.lng.toFixed(4)}`;
  const hit = (await db().meta.get(key))?.value as { at: number; details: PlaceDetails | null } | undefined;
  if (hit && Date.now() - hit.at < 14 * 86400_000) return hit.details ?? "none";
  const r = await getJ<{ details: PlaceDetails | null }>(`/api/place-details?${new URLSearchParams({ lat: String(p.lat), lng: String(p.lng), name: p.name })}`);
  if (!r) return hit ? (hit.details ?? "none") : null; // offline or the map is busy: use an old answer if there is one
  await db().meta.put({ key, value: { at: Date.now(), details: r.details } });
  return r.details ?? "none";
}
