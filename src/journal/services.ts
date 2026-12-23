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
