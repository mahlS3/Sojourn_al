/**
 * Writes src/journal/countries.generated.json: one small list of countries (name, flag, capital,
 * currency, languages, time zones, calling code, centre point) and the currencies they use.
 * The data comes from three libraries, so the app doesn't keep its own copy by hand:
 *   world-countries (mledoze/countries, ODbL), countries-and-timezones, country-to-currency.
 * Run: npm run countries
 */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const world = require("world-countries");
const ct = require("countries-and-timezones");
const toCurrency = require("country-to-currency").default ?? require("country-to-currency");

// Where a country has many zones and none is named after the capital, the one most visitors land in.
const MAIN_ZONE = {
  US: "America/New_York", CA: "America/Toronto", AU: "Australia/Sydney", BR: "America/Sao_Paulo",
  RU: "Europe/Moscow", MX: "America/Mexico_City", CN: "Asia/Shanghai", IN: "Asia/Kolkata",
  ID: "Asia/Jakarta", KZ: "Asia/Almaty", AR: "America/Argentina/Buenos_Aires", CL: "America/Santiago",
  ES: "Europe/Madrid", PT: "Europe/Lisbon", DE: "Europe/Berlin", EC: "America/Guayaquil",
  CD: "Africa/Kinshasa", MN: "Asia/Ulaanbaatar", NZ: "Pacific/Auckland", FR: "Europe/Paris",
  GB: "Europe/London", MY: "Asia/Kuala_Lumpur", VN: "Asia/Ho_Chi_Minh", TR: "Europe/Istanbul",
  UA: "Europe/Kyiv", PF: "Pacific/Tahiti", FM: "Pacific/Pohnpei", KI: "Pacific/Tarawa",
};

const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/gi, "").toLowerCase();

const currencyNames = {};
const countries = [];
for (const c of world) {
  const code = c.cca2;
  const tz = ct.getCountry(code, { deprecated: true });
  if (!tz) continue;
  const AREAS = /^(Africa|America|Antarctica|Arctic|Asia|Atlantic|Australia|Europe|Indian|Pacific)\//;
  const current = (ct.getCountry(code)?.timezones ?? []).filter((z) => AREAS.test(z));
  const all = [...new Set(tz.timezones)].filter((z) => AREAS.test(z));
  const capital = c.capital?.[0] ?? null;
  // Keep the zone named after the capital (Africa/Addis_Ababa) even when the
  // library files it as an alias, because that's the name people look for.
  const byCapital = capital && all.find((z) => norm(z.split("/").at(-1)) === norm(capital));
  const zones = [...new Set([...(byCapital ? [byCapital] : []), ...(MAIN_ZONE[code] && all.includes(MAIN_ZONE[code]) ? [MAIN_ZONE[code]] : []), ...(current.length ? current : all)])].sort();
  if (!zones.length) continue;
  const zone = MAIN_ZONE[code] && zones.includes(MAIN_ZONE[code]) ? MAIN_ZONE[code] : byCapital || zones[0];
  for (const [k, v] of Object.entries(c.currencies ?? {})) currencyNames[k] ??= { name: v.name, symbol: v.symbol ?? "" };
  const currency = toCurrency[code] ?? Object.keys(c.currencies ?? {})[0] ?? null;
  const calling = c.idd?.root ? c.idd.root + (c.idd.suffixes?.length === 1 ? c.idd.suffixes[0] : "") : null;
  countries.push({
    code,
    name: c.name.common,
    flag: c.flag,
    capital,
    region: c.subregion || c.region,
    currency,
    languages: Object.values(c.languages ?? {}),
    zone,
    zones,
    calling,
    lat: c.latlng?.[0] ?? null,
    lng: c.latlng?.[1] ?? null,
  });
}
countries.sort((a, b) => a.name.localeCompare(b.name, "en"));
const currencies = Object.entries(currencyNames)
  .map(([code, v]) => ({ code, ...v }))
  .sort((a, b) => a.code.localeCompare(b.code));

writeFileSync(
  new URL("../src/journal/countries.generated.json", import.meta.url),
  JSON.stringify({ source: "world-countries (ODbL), countries-and-timezones, country-to-currency", countries, currencies }) + "\n",
);
console.log(`${countries.length} countries, ${currencies.length} currencies`);
