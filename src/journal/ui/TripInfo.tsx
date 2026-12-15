"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { db, patch, remove, save, uuid } from "../db";
import { formatMoney, spendSummary } from "../money";
import { buildPackingList } from "../packing";
import { createRoute, moveInRoute, routeTrips, setTripRoute } from "../routes";
import { fetchRate, fetchWeather, searchPlaces, type PlaceHit, type Weather } from "../services";
import { MONTH_LONG, daysInclusive, todayIn } from "../time";
import { isBucketList } from "../trip";
import { COST_CATEGORIES, type CostCategory, type Trip } from "../types";
import { btnGhost, input, label } from "./bits";
import { go } from "./hooks";
import { CountrySelect, CurrencySelect } from "./Pickers";
import { countryByCode, currencyLabel } from "../countries";
import { roughDestination } from "../trails";

const card = "space-y-3 rounded-2xl border border-ink/10 bg-card/70 p-4";

/** Trip info: destination, weather, visa note, money, packing and the trail this trip is on. */
export default function TripInfo({ trip }: { trip: Trip }) {
  const bucket = isBucketList(trip);
  const [weather, setWeather] = useState<Weather | null>(null);
  return (
    <div className="space-y-5">
      <h1 className="font-serif text-3xl">Trip info</h1>
      <Destination trip={trip} />
      {bucket && <BucketExtras trip={trip} />}
      {trip.destination && <WeatherCard trip={trip} weather={weather} onWeather={setWeather} />}
      <VisaNote trip={trip} />
      <Money trip={trip} />
      <Packing trip={trip} weather={weather} />
      <RouteCard trip={trip} />
    </div>
  );
}

function Destination({ trip }: { trip: Trip }) {
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<PlaceHit[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <section className={card}>
      <p className="font-medium">Where</p>
      {trip.destination && (
        <p className="text-sm">
          {trip.destination.name}
          {trip.destination.country && trip.destination.country !== trip.destination.name ? `, ${trip.destination.country}` : ""}
        </p>
      )}
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const cc = trip.destination?.countryCode;
          const c = countryByCode(cc);
          let found = await searchPlaces(c ? `${q}, ${c.name}` : q);
          if (found && c && found.some((h) => h.countryCode === c.code)) found = found.filter((h) => h.countryCode === c.code);
          else if (found && c) found = await searchPlaces(q);
          setFailed(found === null);
          setHits(found);
          setBusy(false);
        }}
      >
        <input className={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={trip.destination ? "Change the place" : "City or area, like Lisbon"} aria-label="Search for the destination" />
        <button className={btnGhost} disabled={busy || q.trim().length < 2}>
          {busy ? "…" : "Find"}
        </button>
      </form>
      {failed && <p className="text-sm text-muted">Place search didn&apos;t answer. Try again in a moment.</p>}
      {hits && hits.length === 0 && <p className="text-sm text-muted">Nothing found. Try the city name in English.</p>}
      {hits && hits.length > 0 && (
        <ul className="space-y-1">
          {hits.map((h, i) => (
            <li key={i}>
              <button
                className="w-full rounded-xl px-3 py-2 text-left text-sm hover:bg-cream/60"
                onClick={async () => {
                  await patch("trips", trip.id, { destination: { name: h.name, lat: h.lat, lng: h.lng, country: h.country, countryCode: h.countryCode } });
                  setHits(null);
                  setQ("");
                }}
              >
                <span className="font-medium">{h.name}</span> <span className="text-muted">{h.area}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">Place search uses OpenStreetMap. Only the words you type are sent.</p>
      <CountryDetails trip={trip} />
    </section>
  );
}

function CountryDetails({ trip }: { trip: Trip }) {
  const c = countryByCode(trip.destination?.countryCode);
  if (!c) {
    return (
      <div>
        <label className={label} htmlFor="ti-co">Country</label>
        <CountrySelect
          id="ti-co"
          value={null}
          onChange={(code) => {
            const d = roughDestination(code, trip.destination?.name ?? "");
            if (d) void patch("trips", trip.id, { destination: trip.destination ? { ...trip.destination, country: d.country, countryCode: d.countryCode } : d });
          }}
        />
      </div>
    );
  }
  const rows: [string, string | null][] = [
    ["Capital", c.capital],
    ["Region", c.region],
    ["Languages", c.languages.join(", ") || null],
    ["Currency", c.currency ? currencyLabel(c.currency) : null],
    ["Calling code", c.calling],
    ["Time zones", c.zones.length > 3 ? `${c.zones.length}, mostly ${c.zone}` : c.zones.join(", ")],
  ];
  return (
    <div className="rounded-xl bg-cream/40 p-3 text-sm">
      <p className="mb-1 font-medium">
        {c.flag} {c.name}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>
      {(c.currency && c.currency !== trip.currency) || c.zone !== trip.timeZone ? (
        <button
          className="mt-2 text-xs text-accent underline"
          onClick={() => patch("trips", trip.id, { currency: c.currency ?? trip.currency, timeZone: c.zones.includes(trip.timeZone) ? trip.timeZone : c.zone })}
        >
          Use {c.name}&apos;s currency and time zone for this trip
        </button>
      ) : null}
    </div>
  );
}

function BucketExtras({ trip }: { trip: Trip }) {
  return (
    <section className={card}>
      <p className="font-medium">How likely, and when</p>
      <div className="inline-flex rounded-full border border-ink/15 bg-card p-1 text-sm" role="radiogroup" aria-label="Priority">
        {(
          [
            ["someday", "Someday"],
            ["realistic", "Realistic soon"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            role="radio"
            aria-checked={trip.priority === k}
            onClick={() => patch("trips", trip.id, { priority: trip.priority === k ? null : k })}
            className={`rounded-full px-4 py-1.5 ${trip.priority === k ? "bg-ink text-paper" : "text-muted hover:bg-cream/60"}`}
          >
            {l}
          </button>
        ))}
      </div>
      <div>
        <label className={label} htmlFor="bt">Best time to go</label>
        <textarea
          id="bt"
          className={input}
          rows={2}
          defaultValue={trip.bestTime ?? ""}
          placeholder="Like: April to June, before the summer crowds"
          onBlur={(e) => e.target.value !== (trip.bestTime ?? "") && patch("trips", trip.id, { bestTime: e.target.value })}
        />
      </div>
    </section>
  );
}

function WeatherCard({ trip, weather, onWeather }: { trip: Trip; weather: Weather | null; onWeather: (w: Weather | null) => void }) {
  const bucket = isBucketList(trip);
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const dest = trip.destination!;
  async function load() {
    setState("busy");
    const w = await fetchWeather(bucket ? { lat: dest.lat, lng: dest.lng, month } : { lat: dest.lat, lng: dest.lng, start: trip.startDate, end: trip.endDate });
    onWeather(w);
    setState(w ? "idle" : "failed");
  }
  return (
    <section className={card}>
      <p className="font-medium">Weather</p>
      {bucket && (
        <select className={input} aria-label="Month" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
          {MONTH_LONG.map((m, i) => (
            <option key={m} value={i + 1}>
              {m}
            </option>
          ))}
        </select>
      )}
      <button className={btnGhost} onClick={load} disabled={state === "busy"}>
        {state === "busy" ? "Checking…" : weather ? "Check again" : "Check the weather"}
      </button>
      {state === "failed" && <p className="text-sm text-muted">The weather service didn&apos;t answer. Try again later.</p>}
      {weather && (
        <div className="text-sm">
          <p>
            {weather.maxC != null ? `Highs around ${Math.round(weather.maxC)}°C, lows around ${Math.round(weather.minC ?? weather.maxC)}°C.` : "No temperatures came back."}{" "}
            {weather.rainyDays != null && `${weather.rainyDays} of ${weather.days} days had rain.`}
          </p>
          <p className="text-xs text-muted">
            {weather.kind === "forecast" ? "Forecast" : weather.kind === "past" ? `What it was, ${weather.from} to ${weather.to}` : `Last year, ${weather.from} to ${weather.to}, as a guide`} · {weather.source} · checked {weather.checkedOn}
          </p>
        </div>
      )}
    </section>
  );
}

function VisaNote({ trip }: { trip: Trip }) {
  return (
    <section className={card}>
      <p className="font-medium">Visa and entry</p>
      <textarea
        className={input}
        rows={2}
        aria-label="Visa note"
        defaultValue={trip.visaNote ?? ""}
        placeholder="Like: no visa needed for 90 days, passport valid 6 months"
        onBlur={(e) => e.target.value !== (trip.visaNote ?? "") && patch("trips", trip.id, { visaNote: e.target.value })}
      />
      <div>
        <label className={label} htmlFor="vc">I checked this on</label>
        <input
          id="vc"
          type="date"
          className={input}
          defaultValue={trip.visaCheckedOn ?? ""}
          onChange={(e) => patch("trips", trip.id, { visaCheckedOn: e.target.value || null })}
        />
      </div>
      <p className="text-xs text-muted">Rules change and depend on your passport. Check the destination&apos;s official government site before you book.</p>
    </section>
  );
}

function Money({ trip }: { trip: Trip }) {
  const costs = useLiveQuery(async () => (await db().costs.where("tripId").equals(trip.id).toArray()).filter((c) => !c.deleted), [trip.id]);
  const [amount, setAmount] = useState("");
  const [cur, setCur] = useState(trip.currency);
  const [cat, setCat] = useState<CostCategory>("food");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const sum = spendSummary(trip, costs ?? []);

  async function addSpend(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(amount.replace(",", "."));
    if (!(n > 0)) return;
    let rate: number | null = 1;
    if (cur !== trip.currency) {
      rate = (await fetchRate(cur, trip.currency))?.rate ?? null;
      setMsg(rate ? "" : "Saved. I couldn't get today's rate, so it's not in the total yet.");
    }
    await save("costs", {
      id: uuid(),
      tripId: trip.id,
      dayId: null,
      itemId: null,
      payerId: "me",
      plannedAmount: null,
      actualAmount: n,
      currency: cur,
      note: note.trim(),
      rateToTrip: rate,
      spentOn: trip.startDate ? todayIn(trip.timeZone) : null,
      category: cat,
    });
    setAmount("");
    setNote("");
  }

  return (
    <section className={card}>
      <p className="font-medium">Money</p>
      <div>
        <label className={label} htmlFor="bud">Rough budget ({trip.currency})</label>
        <input
          id="bud"
          inputMode="decimal"
          className={input}
          defaultValue={trip.budget ?? ""}
          placeholder="Like 1500"
          onBlur={(e) => {
            const v = e.target.value.trim() === "" ? null : Number(e.target.value.replace(",", "."));
            if (v === null || v >= 0) patch("trips", trip.id, { budget: v });
          }}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={!!trip.trackSpending} onChange={(e) => patch("trips", trip.id, { trackSpending: e.target.checked })} />
        Track what I actually spend
      </label>
      {trip.trackSpending && (
        <>
          <p className="text-sm">
            Spent {formatMoney(sum.spent, trip.currency)}
            {sum.left != null && `, ${formatMoney(sum.left, trip.currency)} left`}.
            {sum.unconverted > 0 && ` ${sum.unconverted} not counted yet, waiting for a rate.`}
          </p>
          <form onSubmit={addSpend} className="grid grid-cols-[1fr_5rem] gap-2">
            <input className={input} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" aria-label="Amount spent" />
            <CurrencySelect value={cur} onChange={setCur} label="Currency" />
            <select className={input} value={cat} onChange={(e) => setCat(e.target.value as CostCategory)} aria-label="Kind of spending">
              {COST_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c[0].toUpperCase() + c.slice(1)}
                </option>
              ))}
            </select>
            <button className={btnGhost} type="submit">
              Add
            </button>
            <input className={`${input} col-span-2`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What for (optional)" aria-label="What for" />
          </form>
          {msg && <p className="text-sm text-muted">{msg}</p>}
          <ul className="divide-y divide-ink/10 text-sm">
            {(costs ?? [])
              .filter((c) => c.actualAmount != null)
              .sort((a, b) => b.createdAt - a.createdAt)
              .map((c) => (
                <li key={c.id} className="flex items-center gap-2 py-1.5">
                  <span className="flex-1">
                    {formatMoney(c.actualAmount!, c.currency)} · {c.category ?? "other"}
                    {c.note && <span className="text-muted"> · {c.note}</span>}
                  </span>
                  <button className="rounded-full p-1 text-muted hover:bg-cream" aria-label="Remove this spending" onClick={() => remove("costs", c.id)}>
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
          </ul>
          <p className="text-xs text-muted">Other currencies convert at the European Central Bank rate on the day you add them.</p>
        </>
      )}
    </section>
  );
}

function Packing({ trip, weather }: { trip: Trip; weather: Weather | null }) {
  const [extra, setExtra] = useState("");
  const list = trip.packing ?? [];
  async function make() {
    const items = (await db().items.where("tripId").equals(trip.id).toArray()).filter((i) => !i.deleted);
    const nights = trip.startDate && trip.endDate ? daysInclusive(trip.startDate, trip.endDate) - 1 : Math.max(3, ...items.map((i) => i.roughDay ?? 0));
    const made = buildPackingList({ nights, weather, kinds: items.map((i) => i.type), notes: items.map((i) => `${i.title} ${i.preview?.title ?? ""}`) }, uuid);
    await patch("trips", trip.id, { packing: made });
  }
  const set = (next: typeof list) => patch("trips", trip.id, { packing: next });
  return (
    <section className={card}>
      <p className="font-medium">Packing list</p>
      {list.length === 0 ? (
        <>
          <p className="text-sm text-muted">A starting list from the trip length{weather ? ", the weather" : ""} and what you&apos;ve saved. Edit it as you like.</p>
          <button className={btnGhost} onClick={make}>
            Make a packing list
          </button>
        </>
      ) : (
        <>
          <ul className="space-y-1 text-sm">
            {list.map((p) => (
              <li key={p.id} className="flex items-center gap-2">
                <input type="checkbox" checked={p.done} aria-label={p.label} onChange={() => set(list.map((x) => (x.id === p.id ? { ...x, done: !x.done } : x)))} />
                <span className={`flex-1 ${p.done ? "text-muted line-through" : ""}`}>
                  {p.label}
                  {p.why && <span className="text-xs text-muted"> · {p.why}</span>}
                </span>
                <button className="rounded-full p-1 text-muted hover:bg-cream" aria-label={`Remove ${p.label}`} onClick={() => set(list.filter((x) => x.id !== p.id))}>
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!extra.trim()) return;
              set([...list, { id: uuid(), label: extra.trim(), done: false }]);
              setExtra("");
            }}
          >
            <input className={input} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="Add something" aria-label="Add to the packing list" />
            <button className={btnGhost} aria-label="Add">
              <Plus size={16} />
            </button>
          </form>
        </>
      )}
    </section>
  );
}

function RouteCard({ trip }: { trip: Trip }) {
  const data = useLiveQuery(async () => {
    const d = db();
    const [routes, trips] = await Promise.all([d.routes.toArray(), d.trips.toArray()]);
    return { routes: routes.filter((r) => !r.deleted), trips };
  }, []);
  const [name, setName] = useState("");
  if (!data) return null;
  const mine = trip.routeId ? data.routes.find((r) => r.id === trip.routeId) : undefined;
  const legs = mine ? routeTrips(data.trips, mine.id) : [];
  return (
    <section className={card}>
      <p className="font-medium">Trail</p>
      <p className="text-sm text-muted">Collect trips and bucket lists into one trail, like Lisbon, then Porto, then Seville.</p>
      <select
        className={input}
        aria-label="Trail"
        value={trip.routeId ?? ""}
        onChange={(e) => setTripRoute(trip.id, e.target.value || null)}
      >
        <option value="">Not on a trail</option>
        {data.routes.map((r) => (
          <option key={r.id} value={r.id}>
            {r.title}
          </option>
        ))}
      </select>
      {!trip.routeId && (
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!name.trim()) return;
            await createRoute(name, [trip.id]);
            setName("");
          }}
        >
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="New trail, like Iberia someday" aria-label="New trail name" />
          <button className={btnGhost}>Start</button>
        </form>
      )}
      {mine && (
        <ol className="space-y-1 text-sm">
          {legs.map((t, i) => (
            <li key={t.id} className="flex items-center gap-2">
              <span className="w-5 text-muted">{i + 1}.</span>
              <span className={`flex-1 ${t.id === trip.id ? "font-medium" : ""}`}>{t.title}</span>
              <button className="rounded-full p-1 text-muted hover:bg-cream disabled:opacity-30" disabled={i === 0} aria-label={`Move ${t.title} earlier`} onClick={() => moveInRoute(t.id, -1)}>
                <ArrowUp size={14} />
              </button>
              <button className="rounded-full p-1 text-muted hover:bg-cream disabled:opacity-30" disabled={i === legs.length - 1} aria-label={`Move ${t.title} later`} onClick={() => moveInRoute(t.id, 1)}>
                <ArrowDown size={14} />
              </button>
            </li>
          ))}
        </ol>
      )}
      {mine && (
        <button className={btnGhost} onClick={() => go(`trail/${mine.id}`)}>
          Open {mine.title} to add places
        </button>
      )}
    </section>
  );
}
