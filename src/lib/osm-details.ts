/**
 * Picks the OpenStreetMap feature that matches a saved place, and reads its opening hours,
 * website and phone. Pure functions, so they can be tested without the network.
 */
export type OsmElement = { type: "node" | "way" | "relation"; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

export type PlaceDetails = {
  name: string | null;
  hours: string | null;
  website: string | null;
  phone: string | null;
  osm: { type: OsmElement["type"]; id: number } | null;
};

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\b(the|cafe|restaurant|bar|museum|house|market)\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** How alike two names are, 0 to 1, by shared words. */
export function nameScore(a: string, b: string) {
  const x = new Set(norm(a).split(" ").filter(Boolean));
  const y = new Set(norm(b).split(" ").filter(Boolean));
  if (!x.size || !y.size) return 0;
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  return both / Math.min(x.size, y.size);
}

function dist(lat: number, lng: number, e: OsmElement) {
  const la = e.lat ?? e.center?.lat;
  const lo = e.lon ?? e.center?.lon;
  if (la == null || lo == null) return Infinity;
  const k = Math.cos((lat * Math.PI) / 180);
  return Math.hypot((la - lat) * 111_000, (lo - lng) * 111_000 * k);
}

/** Only http(s) websites; phone kept to digits, spaces, + and dashes. */
function cleanUrl(u?: string) {
  if (!u) return null;
  const v = /^https?:\/\//i.test(u) ? u : `https://${u}`;
  try {
    const url = new URL(v);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
function cleanPhone(p?: string) {
  if (!p) return null;
  const first = p.split(";")[0].trim();
  return /^[+\d][\d\s().-]{5,}$/.test(first) ? first : null;
}

/** The best match: a close name wins; otherwise the nearest named place within 40 m. */
export function pickDetails(name: string, lat: number, lng: number, elements: OsmElement[]): PlaceDetails | null {
  const named = elements.filter((e) => e.tags?.name);
  const scored = named
    .map((e) => ({ e, s: nameScore(name, e.tags!.name!), d: dist(lat, lng, e) }))
    .sort((a, b) => b.s - a.s || a.d - b.d);
  let best = scored.find((x) => x.s >= 0.5);
  if (!best) best = scored.filter((x) => x.d <= 40).sort((a, b) => a.d - b.d)[0];
  if (!best) return null;
  const t = best.e.tags!;
  return {
    name: t.name ?? null,
    hours: t.opening_hours?.trim() || null,
    website: cleanUrl(t.website ?? t["contact:website"] ?? t.url),
    phone: cleanPhone(t.phone ?? t["contact:phone"]),
    osm: { type: best.e.type, id: best.e.id },
  };
}
