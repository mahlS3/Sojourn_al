"use client";

import { Command } from "cmdk";
import { useEffect, useMemo, useState } from "react";
import { MagnifyingGlassIcon, MapPinIcon, XIcon } from "@phosphor-icons/react";
import { COUNTRIES, countryByCode, type Country } from "../../countries";
import { searchDestinations, type PlaceHit } from "../../services";

/** What the picker hands back: a country, and a city or place in it when one was picked. */
export type PlacePick = { countryCode: string | null; place: string };

/** Shown before anything is typed. Cities people often save, with their country. */
const POPULAR: { place: string; code: string }[] = [
  { place: "Lisbon", code: "PT" },
  { place: "Tokyo", code: "JP" },
  { place: "Bali", code: "ID" },
  { place: "Paris", code: "FR" },
  { place: "Bangkok", code: "TH" },
  { place: "Istanbul", code: "TR" },
  { place: "Marrakech", code: "MA" },
  { place: "Cape Town", code: "ZA" },
];

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Countries whose name or capital matches, best first: starts-with before contains. */
export function matchCountries(
  q: string,
  limit = 5,
): { country: Country; viaCapital: boolean }[] {
  const n = norm(q.trim());
  if (!n) return [];
  const scored: { country: Country; viaCapital: boolean; score: number }[] = [];
  for (const c of COUNTRIES) {
    const name = norm(c.name);
    const cap = c.capital ? norm(c.capital) : "";
    const score = name.startsWith(n)
      ? 0
      : cap.startsWith(n)
        ? 1
        : name.includes(n)
          ? 2
          : cap.includes(n)
            ? 3
            : -1;
    if (score >= 0)
      scored.push({
        country: c,
        viaCapital: score === 1 || score === 3,
        score,
      });
  }
  return scored
    .sort(
      (a, b) =>
        a.score - b.score || a.country.name.localeCompare(b.country.name),
    )
    .slice(0, limit);
}

/**
 * One search box for country or city (Mahlet, 23 Dec). Built on cmdk, the library behind
 * shadcn's Command: keyboard, screen-reader and focus handling come from it. Countries match
 * instantly on this device; cities and regions come from OpenStreetMap as you type. Suggestions
 * show under the box, popular places before anything is typed.
 */
export function PlaceSearch({
  value,
  onChange,
  id,
  countriesOnly = false,
  placeholder,
}: {
  value: PlacePick;
  onChange: (pick: PlacePick) => void;
  id?: string;
  /** For pickers that only want a country (a trail, a trip's country). */
  countriesOnly?: boolean;
  placeholder?: string;
}) {
  const chosen = countryByCode(value.countryCode);
  const hasPick = !!chosen || !!value.place;
  const [editing, setEditing] = useState(!hasPick);
  const [q, setQ] = useState("");
  const [remote, setRemote] = useState<PlaceHit[]>([]);
  const [loading, setLoading] = useState(false);
  const countries = useMemo(
    () => matchCountries(q, countriesOnly ? 8 : 4),
    [q, countriesOnly],
  );

  useEffect(() => {
    if (countriesOnly || q.trim().length < 2) return;
    let live = true;
    const t = setTimeout(async () => {
      setLoading(true);
      const hits = (await searchDestinations(q)) ?? [];
      if (live) {
        setRemote(hits.filter((h) => h.countryCode));
        setLoading(false);
      }
    }, 250);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [q, countriesOnly]);

  const pick = (p: PlacePick) => {
    onChange(p);
    setQ("");
    setRemote([]);
    setEditing(false);
  };

  if (!editing && hasPick) {
    return (
      <div className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 shadow-[0_6px_18px_-14px_rgba(23,43,70,0.5)]">
        <span className="text-2xl" aria-hidden>
          {chosen?.flag ?? <MapPinIcon size={22} weight="light" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">
            {value.place || chosen?.name}
          </span>
          {value.place && chosen && (
            <span className="block truncate text-sm text-muted">
              {chosen.name}
            </span>
          )}
        </span>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="min-h-12 rounded-full px-3 text-sm font-medium"
          style={{ color: "var(--sj-accent)" }}
        >
          Change
        </button>
      </div>
    );
  }

  const typed = q.trim().length > 0;
  const cityHits = remote.filter((h) => h.kind !== "country").slice(0, 6);
  const item =
    "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 text-[15px] data-[selected=true]:bg-[color-mix(in_srgb,var(--sj-olive)_12%,transparent)]";
  const heading =
    "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-muted";

  return (
    <Command
      shouldFilter={false}
      label={
        countriesOnly ? "Search for a country" : "Search for a country or city"
      }
      className="overflow-hidden rounded-2xl bg-white shadow-[0_6px_18px_-14px_rgba(23,43,70,0.5)]"
    >
      <div className="flex items-center gap-2 border-b border-ink/10 px-4">
        <MagnifyingGlassIcon
          size={20}
          weight="light"
          className="shrink-0 text-muted"
        />
        <Command.Input
          id={id}
          value={q}
          onValueChange={setQ}
          autoFocus={!hasPick}
          placeholder={
            placeholder ??
            (countriesOnly
              ? "Search for a country"
              : "Search a country or city")
          }
          className="min-h-14 w-full bg-transparent text-base outline-none placeholder:text-muted"
        />
        {typed && (
          <button
            type="button"
            onClick={() => setQ("")}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-ink/5"
            aria-label="Clear search"
          >
            <XIcon size={16} />
          </button>
        )}
        {!typed && hasPick && (
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="min-h-12 shrink-0 px-2 text-sm text-muted"
          >
            Cancel
          </button>
        )}
      </div>
      <Command.List className={`max-h-80 overflow-y-auto p-1.5 ${heading}`}>
        {typed &&
          !loading &&
          countries.length === 0 &&
          cityHits.length === 0 && (
            <Command.Empty className="px-3 py-4 text-sm text-muted">
              No places match “{q.trim()}”.
            </Command.Empty>
          )}
        {!typed && !countriesOnly && (
          <Command.Group heading="Popular">
            {POPULAR.map((p) => {
              const c = countryByCode(p.code);
              return (
                <Command.Item
                  key={p.place}
                  value={`pop-${p.place}`}
                  onSelect={() => pick({ countryCode: p.code, place: p.place })}
                  className={item}
                >
                  <span className="text-xl" aria-hidden>
                    {c?.flag}
                  </span>
                  <span>
                    {p.place}
                    <span className="text-muted">, {c?.name}</span>
                  </span>
                </Command.Item>
              );
            })}
          </Command.Group>
        )}
        {!typed && countriesOnly && (
          <Command.Group heading="All countries">
            {COUNTRIES.map((c) => (
              <Command.Item
                key={c.code}
                value={c.code}
                onSelect={() => pick({ countryCode: c.code, place: "" })}
                className={item}
              >
                <span className="text-xl" aria-hidden>
                  {c.flag}
                </span>
                {c.name}
              </Command.Item>
            ))}
          </Command.Group>
        )}
        {countries.length > 0 && (
          <Command.Group heading="Countries">
            {countries.map(({ country: c }) => (
              <Command.Item
                key={c.code}
                value={`c-${c.code}`}
                onSelect={() => pick({ countryCode: c.code, place: "" })}
                className={item}
              >
                <span className="text-xl" aria-hidden>
                  {c.flag}
                </span>
                <span>
                  {c.name}
                  {c.capital && (
                    <span className="text-muted"> · capital {c.capital}</span>
                  )}
                </span>
              </Command.Item>
            ))}
          </Command.Group>
        )}
        {!countriesOnly && typed && (cityHits.length > 0 || loading) && (
          <Command.Group heading="Cities and places">
            {loading && cityHits.length === 0 && (
              <Command.Loading>
                <span className="block px-3 py-3 text-sm text-muted">
                  Searching…
                </span>
              </Command.Loading>
            )}
            {cityHits.map((h) => {
              const c = countryByCode(h.countryCode);
              return (
                <Command.Item
                  key={`${h.name}-${h.lat}-${h.lng}`}
                  value={`p-${h.name}-${h.lat}-${h.lng}`}
                  onSelect={() =>
                    pick({ countryCode: h.countryCode, place: h.name })
                  }
                  className={item}
                >
                  <span className="text-xl" aria-hidden>
                    {c?.flag ?? "📍"}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">{h.name}</span>
                    <span className="block truncate text-sm text-muted">
                      {h.area ?? c?.name}
                    </span>
                  </span>
                </Command.Item>
              );
            })}
          </Command.Group>
        )}
      </Command.List>
    </Command>
  );
}
