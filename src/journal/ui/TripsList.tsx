"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, FileDown, Link2, MapPinned, Plus, Route, Settings } from "lucide-react";
import { useState } from "react";
import { db } from "../db";
import { countryByCode, countryForZone } from "../countries";
import { createTrail, startTrip, trailStops } from "../trails";
import { guessTimeZone, isBucketList, loadBangkokTestTrip } from "../trip";
import { prettyDate, todayIn, addDays } from "../time";
import { Sheet, Thumb, btnGhost, btnPrimary, input, label } from "./bits";
import DateRangeField from "./DateRangeField";
import { CountrySelect, CurrencySelect, ZoneSelect } from "./Pickers";
import { go } from "./hooks";
import { authClient } from "@/lib/auth-client";

export const COMMON_ZONES = [
  "Asia/Bangkok",
  "Africa/Addis_Ababa",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Asia/Dubai",
  "Africa/Nairobi",
  "UTC",
];

export function allZones(): string[] {
  try {
    const fn = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf;
    if (fn) return fn("timeZone");
  } catch {
    /* old browser */
  }
  return COMMON_ZONES;
}

export default function TripsList() {
  // Dated trips newest first, then bucket-list trips (no dates yet) newest first.
  const trips = useLiveQuery(async () =>
    (await db().trips.toArray())
      .filter((t) => !t.deleted)
      .sort((a, b) => {
        const ba = isBucketList(a) ? 1 : 0;
        const bb = isBucketList(b) ? 1 : 0;
        return ba - bb || b.startDate.localeCompare(a.startDate) || b.createdAt - a.createdAt;
      }),
  );
  const routes = useLiveQuery(async () => new Map((await db().routes.toArray()).filter((r) => !r.deleted).map((r) => [r.id, r])));
  const [open, setOpen] = useState(false);
  const [startDated, setStartDated] = useState(true);
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState(false);
  const [trailName, setTrailName] = useState("");

  function subtitle(t: NonNullable<typeof trips>[number]) {
    const when = isBucketList(t)
      ? `Bucket list${t.priority === "someday" ? " · someday" : t.priority === "realistic" ? " · realistic soon" : " · no dates yet"}`
      : `${prettyDate(t.startDate, false)} – ${prettyDate(t.endDate, false)}`;
    const r = t.routeId ? routes?.get(t.routeId) : undefined;
    if (!r) return when;
    const n = trips!.filter((x) => x.routeId === r.id).length;
    return `${when} · on ${r.title}, ${t.routeOrder ?? "?"} of ${n}`;
  }

  async function loadTest() {
    setBusy(true);
    try {
      const t = await loadBangkokTestTrip();
      go(`t/${t.id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md px-5 pb-28 pt-8 lg:max-w-4xl lg:pt-12">
      <header className="mb-8 flex items-start justify-between">
        <div>
          <p className="font-hand text-2xl text-accent">your trips</p>
          <h1 className="font-serif text-4xl tracking-tight">
            sojourn<span className="text-muted">(al)</span>
          </h1>
        </div>
        <button className="rounded-full p-2 hover:bg-ink/5" aria-label="Settings" onClick={() => go("settings")}>
          <Settings size={22} />
        </button>
      </header>

      {trips === undefined ? null : trips.length === 0 ? (
        <Welcome
          onBucket={() => {
            setStartDated(false);
            setOpen(true);
          }}
          onTrip={() => {
            setStartDated(true);
            setOpen(true);
          }}
        />
      ) : (
        <ul className="space-y-4 sm:grid sm:grid-cols-2 sm:gap-4 sm:space-y-0 lg:grid-cols-3">
          {trips.map((t, i) => (
            <li key={t.id}>
              <button
                onClick={() => go(`t/${t.id}`)}
                className={`flex w-full items-center gap-4 rounded-2xl border border-ink/10 bg-card/80 p-4 text-left shadow-sm transition hover:bg-card ${i % 2 ? "rotate-[0.4deg]" : "-rotate-[0.4deg]"}`}
              >
                {t.coverMediaId ? (
                  <Thumb mediaId={t.coverMediaId} className="h-16 w-16 rounded-lg" />
                ) : (
                  <div className="grid h-16 w-16 place-items-center rounded-lg bg-ink/5 font-serif text-2xl">
                    {t.title.slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-serif text-2xl">{t.title}</p>
                  <p className="text-sm text-muted">{subtitle(t)}</p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      {!!routes?.size && (
        <section className="mt-8">
          <p className="mb-2 font-hand text-xl text-accent">your trails</p>
          <ul className="space-y-2">
            {[...routes.values()].map((r) => {
              const stops = trips ? trailStops(trips, r.id) : [];
              return (
                <li key={r.id}>
                  <button
                    onClick={() => go(`trail/${r.id}`)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-ink/10 bg-card/80 p-4 text-left shadow-sm hover:bg-card"
                  >
                    <Route size={20} className="shrink-0 text-muted" />
                    <div className="min-w-0">
                      <p className="truncate font-serif text-xl">{r.title}</p>
                      <p className="truncate text-sm text-muted">{stops.length ? stops.map((t) => t.title).join(" → ") : "No places yet"}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:grid sm:grid-cols-2">
        <button
          className={btnPrimary}
          onClick={() => {
            setStartDated(true);
            setOpen(true);
          }}
        >
          <Plus size={18} /> New trip
        </button>
        {naming ? (
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const t = await createTrail(trailName);
              setNaming(false);
              setTrailName("");
              go(`trail/${t.id}`);
            }}
          >
            <input className={input} value={trailName} onChange={(e) => setTrailName(e.target.value)} placeholder="Trail name, like Iberia someday" aria-label="New trail name" autoFocus />
            <button className={btnGhost}>Start</button>
          </form>
        ) : (
          <button className={btnGhost} onClick={() => setNaming(true)}>
            <Route size={16} /> New trail
          </button>
        )}
        <button className={btnGhost} onClick={() => go("share")}>
          <Link2 size={16} /> Paste a link from Instagram or TikTok
        </button>
        <button className={btnGhost} onClick={() => go("import")}>
          <FileDown size={16} /> Import all my saved posts
        </button>
        {!!trips?.length && (
          <button className={btnGhost} onClick={() => go("places")}>
            <MapPinned size={16} /> Map of everything I saved
          </button>
        )}
        {!trips?.some((t) => t.title === "Bangkok" && t.startDate === "2026-12-01") && (
          <button className={btnGhost} onClick={loadTest} disabled={busy}>
            <BookOpen size={16} /> {busy ? "Loading…" : "Load the Bangkok test trip"}
          </button>
        )}
      </div>

      <NewTripSheet key={`${open}-${startDated}`} open={open} onClose={() => setOpen(false)} startDated={startDated} />
    </main>
  );
}

const STEPS = [
  { emoji: "💭", h: "Bucket list", p: "Save places from Instagram, TikTok or anywhere, before you have dates." },
  { emoji: "🧭", h: "Trail", p: "Link a few places into one route, like Tokyo then Kyoto then Seoul." },
  { emoji: "🗓️", h: "Trip", p: "Give it dates and it becomes a day-by-day plan with bookings, documents and a budget." },
  { emoji: "📖", h: "Journal", p: "While you travel, photos and three words a day turn it into a journal. It works with no signal." },
];

/** First visit: how the pieces fit, an account for backup and sharing, and a first thing to do. */
function Welcome({ onBucket, onTrip }: { onBucket: () => void; onTrip: () => void }) {
  const session = authClient.useSession();
  return (
    <section className="space-y-5">
      <div>
        <p className="font-serif text-2xl">Welcome</p>
        <p className="text-muted">Sojournal goes with a trip from the first idea to the last photo.</p>
      </div>
      <ol className="space-y-3">
        {STEPS.map((s, i) => (
          <li key={s.h} className="flex gap-3 rounded-2xl border border-ink/10 bg-card/70 p-3">
            <span aria-hidden className="text-2xl">{s.emoji}</span>
            <span>
              <span className="font-medium">
                {i + 1}. {s.h}
              </span>
              <span className="block text-sm text-muted">{s.p}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="grid gap-2">
        <button className={btnPrimary} onClick={onBucket}>
          Start a bucket list
        </button>
        <button className={btnGhost} onClick={onTrip}>
          I have dates: plan a trip
        </button>
      </div>
      {!session.isPending && !session.data?.user && (
        <p className="rounded-2xl bg-cream/70 p-3 text-sm">
          Everything saves on this phone without an account. A free account backs it up and lets you share trips.{" "}
          <button className="underline" onClick={() => go("settings")}>
            Create one
          </button>
        </p>
      )}
    </section>
  );
}

function NewTripSheet({ open, onClose, trailId, startDated = true }: { open: boolean; onClose: () => void; trailId?: string | null; startDated?: boolean }) {
  const here = guessTimeZone();
  const today = todayIn(here);
  const [country, setCountry] = useState<string | null>(null);
  const [place, setPlace] = useState("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(addDays(today, 6));
  const [tz, setTz] = useState(here);
  const [home, setHome] = useState(here);
  const [currency, setCurrency] = useState(countryForZone(here)?.currency ?? "USD");
  const [dated, setDated] = useState(startDated);
  const [trail, setTrail] = useState<string>(trailId ?? "");
  const [trailName, setTrailName] = useState("");
  const [err, setErr] = useState("");
  const trails = useLiveQuery(async () => (await db().routes.toArray()).filter((r) => !r.deleted), []);
  const c = countryByCode(country);

  function pickCountry(code: string | null) {
    setCountry(code);
    const next = countryByCode(code);
    if (next) {
      setTz(next.zone);
      if (next.currency) setCurrency(next.currency);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!country && !place.trim()) return setErr("Pick a country, or name the place.");
    if (dated && end < start) return setErr("The end date is before the start date.");
    if (trail === "new" && !trailName.trim()) return setErr("Give the new trail a name.");
    const toTrail = trail === "new" ? (await createTrail(trailName)).id : trail || null;
    const t = await startTrip({
      countryCode: country,
      place,
      startDate: dated ? start : "",
      endDate: dated ? end : "",
      timeZone: tz,
      homeTimeZone: home,
      currency,
      trailId: toTrail,
    });
    onClose();
    go(`t/${t.id}`);
  }

  return (
    <Sheet open={open} onClose={onClose} title="New trip">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={label} htmlFor="tco">Where to?</label>
          <CountrySelect id="tco" value={country} onChange={pickCountry} />
          {c && (
            <p className="mt-1 text-xs text-muted">
              {c.capital ? `Capital ${c.capital} · ` : ""}
              {c.languages.slice(0, 3).join(", ")}
              {c.calling ? ` · calling code ${c.calling}` : ""}
            </p>
          )}
        </div>
        <div>
          <label className={label} htmlFor="tt">City or place (optional)</label>
          <input id="tt" className={input} value={place} onChange={(e) => setPlace(e.target.value)} placeholder={c?.capital ?? "Lisbon"} />
        </div>
        <div>
          <span className={label}>When</span>
          <div className="grid grid-cols-2 gap-1 rounded-full border border-ink/15 bg-card p-1 text-sm" role="radiogroup" aria-label="When">
            {(
              [
                [true, "I have dates"],
                [false, "Bucket list, no dates"],
              ] as const
            ).map(([v, l]) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={dated === v}
                onClick={() => setDated(v)}
                className={`rounded-full px-3 py-1.5 ${dated === v ? "bg-ink text-paper" : "text-muted hover:bg-cream/60"}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        {dated ? (
          <DateRangeField
            start={start}
            end={end}
            onChange={(a, b) => {
              setStart(a);
              setEnd(b);
            }}
          />
        ) : (
          <p className="text-sm text-muted">Save links, places, food and things to do now. Add dates whenever the trip is real.</p>
        )}
        <div>
          <label className={label} htmlFor="tz">Time zone there</label>
          <ZoneSelect id="tz" value={tz} onChange={setTz} country={country} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="th">Home time zone</label>
            <ZoneSelect id="th" value={home} onChange={setHome} country={countryForZone(here)?.code} />
          </div>
          <div>
            <label className={label} htmlFor="tc">Currency</label>
            <CurrencySelect id="tc" value={currency} onChange={setCurrency} />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="ttr">Part of a trail?</label>
          <select id="ttr" className={input} value={trail} onChange={(e) => setTrail(e.target.value)}>
            <option value="">No</option>
            {trails?.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
            <option value="new">Start a new trail…</option>
          </select>
          {trail === "new" && (
            <input className={`${input} mt-2`} value={trailName} onChange={(e) => setTrailName(e.target.value)} placeholder="Trail name, like Iberia someday" aria-label="New trail name" />
          )}
        </div>
        {err && <p className="text-sm text-accent">{err}</p>}
        <button className={`${btnPrimary} w-full`} type="submit">
          {dated ? "Start the trip" : "Start the bucket list"}
        </button>
      </form>
    </Sheet>
  );
}
