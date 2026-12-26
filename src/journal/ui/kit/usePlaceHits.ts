"use client";

import { useEffect, useState } from "react";
import { COUNTRIES, countryByCode } from "../../countries";
import { searchDestinations, type PlaceHit } from "../../services";

/**
 * The city and country search behind the bucket list's add box and the "New bucket list" drawer:
 * popular places and capitals first, then OpenStreetMap places as the person types.
 */

/** Places travellers search for most, ranked first. Coordinates are looked up when one is picked. */
const POPULAR: [string, string][] = [
  ["Bangkok", "TH"], ["Bali", "ID"], ["Paris", "FR"], ["London", "GB"], ["Tokyo", "JP"], ["Kyoto", "JP"], ["Osaka", "JP"], ["Seoul", "KR"],
  ["Lisbon", "PT"], ["Porto", "PT"], ["Rome", "IT"], ["Florence", "IT"], ["Venice", "IT"], ["Barcelona", "ES"], ["Madrid", "ES"], ["Seville", "ES"],
  ["Amsterdam", "NL"], ["Berlin", "DE"], ["Prague", "CZ"], ["Vienna", "AT"], ["Budapest", "HU"], ["Istanbul", "TR"], ["Athens", "GR"], ["Santorini", "GR"],
  ["Dubai", "AE"], ["Marrakesh", "MA"], ["Cairo", "EG"], ["Cape Town", "ZA"], ["Zanzibar", "TZ"], ["Nairobi", "KE"], ["Addis Ababa", "ET"],
  ["New York", "US"], ["Los Angeles", "US"], ["San Francisco", "US"], ["Mexico City", "MX"], ["Cancún", "MX"], ["Rio de Janeiro", "BR"], ["Buenos Aires", "AR"],
  ["Singapore", "SG"], ["Hong Kong", "HK"], ["Hanoi", "VN"], ["Ho Chi Minh City", "VN"], ["Chiang Mai", "TH"], ["Phuket", "TH"], ["Kuala Lumpur", "MY"],
  ["Sydney", "AU"], ["Melbourne", "AU"], ["Reykjavík", "IS"], ["Edinburgh", "GB"], ["Dublin", "IE"],
];

/** Popular places, capitals and countries that start with the words typed, so "Bang" offers Bangkok before Banga. */
export function knownPlaces(q: string): PlaceHit[] {
  const n = q.trim().toLowerCase();
  if (n.length < 2) return [];
  const out: PlaceHit[] = [];
  const fold = (x: string) => x.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  for (const [name, code] of POPULAR) {
    const c = countryByCode(code);
    if (c && fold(name).startsWith(fold(n)) && c.lat != null && c.lng != null)
      out.push({ name, area: c.name, lat: c.lat, lng: c.lng, country: c.name, countryCode: c.code, kind: "capital" });
  }
  for (const c of COUNTRIES) {
    if (c.capital?.toLowerCase().startsWith(n) && c.lat != null && c.lng != null && !out.some((o) => o.name === c.capital))
      out.push({ name: c.capital, area: c.name, lat: c.lat, lng: c.lng, country: c.name, countryCode: c.code, kind: "capital" });
    if (c.name.toLowerCase().startsWith(n) && c.lat != null && c.lng != null)
      out.push({ name: c.name, area: null, lat: c.lat, lng: c.lng, country: c.name, countryCode: c.code, kind: "country" });
  }
  return out.slice(0, 3);
}

/** Search places as the person types, a moment after they stop. Well-known places come first. */
export function usePlaceHits(q: string | null) {
  return usePlaceSearch(q).hits;
}

/** The same search, also saying whether it has finished for these words (so "no places" shows only then). */
export function usePlaceSearch(q: string | null): { hits: PlaceHit[]; done: boolean } {
  const [res, setRes] = useState<{ q: string; hits: PlaceHit[] } | null>(null);
  useEffect(() => {
    if (!q || q.trim().length < 2) return;
    let live = true;
    const t = setTimeout(async () => {
      const known = knownPlaces(q);
      const found = (await searchDestinations(q)) ?? [];
      const seen = new Set(known.map((h) => `${h.name.toLowerCase()}|${h.countryCode}`));
      const hits = [...known, ...found.filter((h) => !seen.has(`${h.name.toLowerCase()}|${h.countryCode}`))];
      if (live) setRes({ q, hits: hits.slice(0, 4) });
    }, 300);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q]);
  const done = !!q && res?.q === q;
  return { hits: done ? res!.hits : [], done };
}

/** A capital from the country list carries the country's middle point; find the city itself. */
export async function exactPlace(h: PlaceHit): Promise<PlaceHit> {
  if (h.kind !== "capital") return h;
  const found = (await searchDestinations(`${h.name}, ${h.country}`)) ?? [];
  return found.find((f) => f.countryCode === h.countryCode) ?? h;
}
