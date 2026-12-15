/** Country and currency details, generated from libraries by scripts/make-countries.mjs (npm run countries). */
import data from "./countries.generated.json";

export type Country = {
  code: string;
  name: string;
  flag: string;
  capital: string | null;
  region: string;
  currency: string | null;
  languages: string[];
  /** The time zone most visitors land in; zones lists all of them. */
  zone: string;
  zones: string[];
  calling: string | null;
  lat: number | null;
  lng: number | null;
};
export type Currency = { code: string; name: string; symbol: string };

export const COUNTRIES = data.countries as Country[];
export const CURRENCIES = data.currencies as Currency[];
export const COUNTRY_DATA_SOURCE = data.source;

const byCode = new Map(COUNTRIES.map((c) => [c.code, c]));
export function countryByCode(code: string | null | undefined): Country | undefined {
  return code ? byCode.get(code.toUpperCase()) : undefined;
}

/** The country a time zone belongs to, when only one country uses it. */
export function countryForZone(zone: string): Country | undefined {
  const hits = COUNTRIES.filter((c) => c.zones.includes(zone));
  const main = hits.filter((c) => c.zone === zone);
  // Small territories can share a big neighbour's zone (Christmas Island uses
  // Asia/Bangkok), so prefer the country whose capital names the zone.
  const city = zone.split("/").at(-1)?.replace(/_/g, " ").toLowerCase();
  return main.find((c) => c.capital?.toLowerCase() === city) ?? main[0] ?? (hits.length === 1 ? hits[0] : undefined);
}

export function currencyLabel(code: string): string {
  const c = CURRENCIES.find((x) => x.code === code);
  return c ? `${c.code} · ${c.name}` : code;
}
