"use client";
/** A trail: places you keep adding, in order. Each stop is a trip or a bucket list. */
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, X } from "lucide-react";
import { useState } from "react";
import { countryByCode } from "../countries";
import { db, patch } from "../db";
import { gapWords, legBetween, moveInTrail, setTripTrail, startTrip, trailSpan, trailStops } from "../trails";
import TrailMap from "./TrailMap";
import { Fragment } from "react";
import { prettyDate } from "../time";
import { isBucketList } from "../trip";
import { btnGhost, btnPrimary, input, label } from "./bits";
import { go } from "./hooks";
import { CountrySelect } from "./Pickers";

export default function TrailView({ id }: { id: string }) {
  const data = useLiveQuery(async () => {
    const d = db();
    const [trail, trips] = await Promise.all([d.routes.get(id), d.trips.toArray()]);
    return { trail, trips: trips.filter((t) => !t.deleted) };
  }, [id]);
  const [country, setCountry] = useState<string | null>(null);
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data) return null;
  const { trail, trips } = data;
  if (!trail || trail.deleted) {
    return (
      <main className="mx-auto max-w-md px-5 pt-8">
        <p>This trail isn&apos;t here any more.</p>
        <button className={btnGhost} onClick={() => go("trips")}>Back to trips</button>
      </main>
    );
  }
  const stops = trailStops(trips, id);
  const others = trips.filter((t) => t.routeId !== id);
  const span = trailSpan(stops);

  async function addPlace(e: React.FormEvent) {
    e.preventDefault();
    if (!country && !place.trim()) return;
    setBusy(true);
    try {
      await startTrip({ countryCode: country, place, trailId: id });
      setPlace("");
      setCountry(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-6 px-5 pb-28 pt-8">
      <button className="flex items-center gap-1 text-sm text-muted" onClick={() => go("trips")}>
        <ArrowLeft size={16} /> Trips
      </button>
      <div>
        <p className="font-hand text-xl text-accent">trail</p>
        <input
          className="w-full bg-transparent font-serif text-3xl outline-none"
          defaultValue={trail.title}
          aria-label="Trail name"
          onBlur={(e) => e.target.value.trim() && e.target.value !== trail.title && patch("routes", id, { title: e.target.value.trim() })}
        />
        <p className="text-sm text-muted">
          {stops.length} {stops.length === 1 ? "place" : "places"}
          {span ? ` · ${prettyDate(span.start, false)} – ${prettyDate(span.end, false)}` : ""}
        </p>
      </div>

      {stops.length > 0 && <TrailMap stops={stops} />}

      <ol className="space-y-2">
        {stops.map((t, i) => {
          const c = countryByCode(t.destination?.countryCode);
          const leg = i > 0 ? legBetween(stops[i - 1], t) : null;
          const legText = leg ? [leg.km != null ? `about ${leg.km.toLocaleString()} km` : null, gapWords(leg.gapDays)].filter(Boolean).join(" · ") : "";
          return (
            <Fragment key={t.id}>
            {legText && (
              <li aria-hidden={false} className={`ml-6 border-l-2 border-dashed border-ink/20 py-1 pl-3 text-xs ${leg!.gapDays != null && leg!.gapDays < -1 ? "text-accent" : "text-muted"}`}>
                {legText}
              </li>
            )}
            <li className="flex items-center gap-2 rounded-2xl border border-ink/10 bg-card/80 p-3">
              <span className="w-5 text-sm text-muted">{i + 1}.</span>
              <button className="min-w-0 flex-1 text-left" onClick={() => go(`t/${t.id}`)}>
                <p className="truncate font-serif text-xl">
                  {c?.flag ? `${c.flag} ` : ""}
                  {t.title}
                </p>
                <p className="text-xs text-muted">
                  {isBucketList(t) ? "Bucket list" : `${prettyDate(t.startDate, false)} – ${prettyDate(t.endDate, false)}`}
                  {c && c.name !== t.title ? ` · ${c.name}` : ""}
                </p>
              </button>
              <button className="rounded-full p-1 text-muted hover:bg-cream disabled:opacity-30" disabled={i === 0} aria-label={`Move ${t.title} earlier`} onClick={() => moveInTrail(t.id, -1)}>
                <ArrowUp size={14} />
              </button>
              <button className="rounded-full p-1 text-muted hover:bg-cream disabled:opacity-30" disabled={i === stops.length - 1} aria-label={`Move ${t.title} later`} onClick={() => moveInTrail(t.id, 1)}>
                <ArrowDown size={14} />
              </button>
              <button className="rounded-full p-1 text-muted hover:bg-cream" aria-label={`Take ${t.title} off this trail`} onClick={() => setTripTrail(t.id, null)}>
                <X size={14} />
              </button>
            </li>
            </Fragment>
          );
        })}
      </ol>

      <form onSubmit={addPlace} className="space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4">
        <p className="font-medium">Add a place</p>
        <p className="text-sm text-muted">It starts as a bucket list on this trail. Give it dates when it&apos;s real.</p>
        <CountrySelect value={country} onChange={setCountry} />
        <input className={input} value={place} onChange={(e) => setPlace(e.target.value)} placeholder="City or place (optional)" aria-label="City or place" />
        <button className={`${btnPrimary} w-full`} disabled={busy || (!country && !place.trim())}>
          <Plus size={16} /> Add to the trail
        </button>
      </form>

      {others.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4">
          <label className={label} htmlFor="tr-add">Add a bucket list or trip you already have</label>
          <select
            id="tr-add"
            className={input}
            value=""
            onChange={(e) => e.target.value && setTripTrail(e.target.value, id)}
          >
            <option value="">Choose one</option>
            {[...others.filter(isBucketList), ...others.filter((t) => !isBucketList(t))].map((t) => (
              <option key={t.id} value={t.id}>
                {isBucketList(t) ? "Bucket list: " : ""}
                {t.title}
                {t.routeId ? " (moves it from its other trail)" : ""}
              </option>
            ))}
          </select>
        </div>
      )}
    </main>
  );
}
