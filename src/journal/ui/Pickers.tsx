"use client";
/** Plain pickers for country, currency and time zone. Their look gets redone in the UI pass. */
import { COUNTRIES, CURRENCIES, countryByCode } from "../countries";
import { allZones } from "./TripsList";
import { input } from "./bits";

export function CountrySelect({
  value,
  onChange,
  id,
  allowNone = true,
}: {
  value: string | null;
  onChange: (code: string | null) => void;
  id?: string;
  allowNone?: boolean;
}) {
  return (
    <select id={id} className={input} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)}>
      {allowNone && <option value="">Pick a country</option>}
      {COUNTRIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.flag} {c.name}
        </option>
      ))}
    </select>
  );
}

export function CurrencySelect({ value, onChange, id, label }: { value: string; onChange: (code: string) => void; id?: string; label?: string }) {
  const known = CURRENCIES.some((c) => c.code === value);
  return (
    <select id={id} aria-label={label} className={input} value={value} onChange={(e) => onChange(e.target.value)}>
      {!known && <option value={value}>{value}</option>}
      {CURRENCIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.code} · {c.name}
        </option>
      ))}
    </select>
  );
}

/** Time zones, with the chosen country's zones first. */
export function ZoneSelect({ value, onChange, id, country }: { value: string; onChange: (z: string) => void; id?: string; country?: string | null }) {
  const local = countryByCode(country)?.zones ?? [];
  const rest = allZones().filter((z) => !local.includes(z));
  const all = [...local, ...rest];
  return (
    <select id={id} className={input} value={value} onChange={(e) => onChange(e.target.value)}>
      {!all.includes(value) && <option>{value}</option>}
      {local.length > 0 && (
        <optgroup label="In this country">
          {local.map((z) => (
            <option key={z}>{z}</option>
          ))}
        </optgroup>
      )}
      <optgroup label={local.length ? "Everywhere else" : "All time zones"}>
        {rest.map((z) => (
          <option key={z}>{z}</option>
        ))}
      </optgroup>
    </select>
  );
}
