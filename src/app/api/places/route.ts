/**
 * Place search for saves, bucket lists and the trip's destination. Uses Photon
 * (OpenStreetMap data, free, no key), and Nominatim (also OpenStreetMap) when
 * Photon doesn't answer. Only the search words are sent, never who is asking.
 */
import { cached, getJson } from "@/lib/cache";
import { json } from "@/lib/session";

type Hit = { name: string; area: string | null; lat: number; lng: number; country: string | null; countryCode: string | null; kind: string | null };

type Nom = { lat: string; lon: string; name?: string; display_name?: string; type?: string; address?: Record<string, string | undefined> };

async function nominatim(q: string): Promise<Hit[]> {
  const rows = (await getJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5&accept-language=en&q=${encodeURIComponent(q)}`)) as Nom[];
  return rows.map((r) => {
    const a = r.address ?? {};
    const name = r.name || r.display_name?.split(",")[0] || q;
    const area = [a.city ?? a.town ?? a.village, a.state, a.country].filter((x, i, arr) => x && x !== name && arr.indexOf(x) === i);
    return { name, area: area.join(", ") || null, lat: Number(r.lat), lng: Number(r.lon), country: a.country ?? null, countryCode: a.country_code?.toUpperCase() ?? null, kind: r.type ?? null };
  });
}

type Feature = {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, string | undefined>;
};

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 120);
  // scope=destinations keeps to cities, towns, regions, islands and countries (the trip picker).
  const destinations = url.searchParams.get("scope") === "destinations";
  const layers = destinations ? "&layer=city&layer=locality&layer=district&layer=county&layer=state&layer=country" : "";
  if (q.length < 2) return json({ results: [] });
  try {
    const results = await cached(`places:${destinations ? "d:" : ""}${q.toLowerCase()}`, 7 * 86400_000, async (): Promise<Hit[]> => {
      let data: { features?: Feature[] };
      try {
        data = (await getJson(`https://photon.komoot.io/api/?limit=${destinations ? 8 : 5}&lang=en${layers}&q=${encodeURIComponent(q)}`)) as { features?: Feature[] };
      } catch (e) {
        console.warn("place search: Photon failed, trying Nominatim", e instanceof Error ? e.message : e);
        return nominatim(q);
      }
      return (data.features ?? [])
        .filter((f) => f.geometry?.coordinates)
        .map((f) => {
          const p = f.properties ?? {};
          const [lng, lat] = f.geometry!.coordinates!;
          const area = [p.city ?? p.town ?? p.village, p.state, p.country].filter((x, i, a) => x && x !== p.name && a.indexOf(x) === i);
          return {
            name: p.name ?? area[0] ?? q,
            area: area.join(", ") || null,
            lat,
            lng,
            country: p.country ?? null,
            countryCode: p.countrycode?.toUpperCase() ?? null,
            kind: p.osm_value ?? null,
          };
        });
    });
    return json({ results, source: "OpenStreetMap via Photon" });
  } catch (e) {
    console.warn("place search failed", e instanceof Error ? e.message : e);
    return json({ results: [], error: "unavailable" }, 502);
  }
}
