"use client";

import { AirplaneTiltIcon, PlusIcon, SpinnerGapIcon, TrashIcon } from "@phosphor-icons/react";
import { useEffect, useState, type FormEvent } from "react";
import { bytes, deleteTrip, listTrips, loadTrip, requestPersist, saveTrip, storageEstimate } from "@/lib/journal/store";
import { COMMON_ZONES, addDays, datesBetween, longDate, nowIso, todayIn, uid } from "@/lib/journal/time";
import type { TripDoc, TripSummary } from "@/lib/journal/types";
import { loadBangkokDemo } from "./seedLoader";
import { Empty, StoredImage, field, label } from "./ui";

export default function TripList({ go, shareBanner }: { go: (hash: string) => void; shareBanner?: boolean }) {
  const [trips, setTrips] = useState<TripSummary[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [seeding, setSeeding] = useState<string | null>(null);
  const [storage, setStorage] = useState<Awaited<ReturnType<typeof storageEstimate>>>(null);
  const localZone = typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC";
  const [form, setForm] = useState(() => {
    const start = todayIn(localZone);
    return { title: "", start, end: addDays(start, 6), zone: localZone, currency: "USD" };
  });

  const refresh = () => {
    listTrips().then(setTrips);
    storageEstimate().then(setStorage);
  };
  useEffect(refresh, []);

  async function create(e: FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || form.end < form.start) return;
    const now = nowIso();
    const doc: TripDoc = {
      version: 1,
      trip: { id: uid(), title: form.title.trim(), startDate: form.start, endDate: form.end, timeZone: form.zone, currency: form.currency.toUpperCase() || "USD", createdAt: now, updatedAt: now },
      days: datesBetween(form.start, form.end).map((date) => ({ id: uid(), date, title: "", note: "", threeWords: "" })),
      items: [],
      places: [],
      media: [],
      note: { body: "", attachments: [] },
      checklists: { documents: [], packing: [], gifts: [] },
      extras: [],
    };
    await saveTrip(doc);
    requestPersist();
    go(`/trip/${doc.trip.id}`);
  }

  async function seed() {
    setSeeding("Loading the Bangkok trip…");
    requestPersist();
    const id = await loadBangkokDemo((d, t) => setSeeding(`Placing photos ${d} of ${t}…`));
    setSeeding(null);
    go(`/trip/${id}`);
  }

  const zones = COMMON_ZONES.includes(form.zone) ? COMMON_ZONES : [form.zone, ...COMMON_ZONES];

  return (
    <div>
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="font-hand text-2xl text-accent">your trips</p>
          <h1 className="font-serif text-4xl italic tracking-tight">Trip journal</h1>
        </div>
        <button onClick={() => setCreating((c) => !c)} className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-cream shadow-lg shadow-accent/25">
          <PlusIcon weight="bold" /> New trip
        </button>
      </div>

      {shareBanner && <p className="mt-4 rounded-xl bg-mustard/20 px-4 py-3 text-sm">Pick the trip that the shared link should go into.</p>}

      {creating && (
        <form onSubmit={create} className="mt-5 space-y-3 rounded-2xl border border-ink/10 bg-white p-4 shadow-sm">
          <div>
            <label className={label} htmlFor="t-title">Where are you going?</label>
            <input id="t-title" autoFocus required className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Lisbon with the girls" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label} htmlFor="t-start">First day</label>
              <input id="t-start" type="date" required className={field} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value, end: form.end < e.target.value ? e.target.value : form.end })} />
            </div>
            <div>
              <label className={label} htmlFor="t-end">Last day</label>
              <input id="t-end" type="date" required min={form.start} className={field} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} />
            </div>
            <div>
              <label className={label} htmlFor="t-zone">Time zone there</label>
              <select id="t-zone" className={field} value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })}>
                {zones.map((z) => <option key={z} value={z}>{z.replace(/_/g, " ")}</option>)}
              </select>
            </div>
            <div>
              <label className={label} htmlFor="t-cur">Currency</label>
              <input id="t-cur" maxLength={3} className={field} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
            </div>
          </div>
          <p className="text-xs text-muted">This makes {datesBetween(form.start, form.end).length} days, one page for each.</p>
          <button type="submit" className="w-full rounded-full bg-navy py-2.5 font-medium text-cream">Create trip</button>
        </form>
      )}

      <div className="mt-6 space-y-3">
        {trips === null ? (
          <div className="h-24 animate-pulse rounded-2xl bg-cream" />
        ) : trips.length === 0 ? (
          <Empty>No trips yet. Start one, or open the Bangkok demo trip to see how it works.</Empty>
        ) : (
          trips.map((t) => (
            <div key={t.id} className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-ink/10 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
              <button onClick={() => go(`/trip/${t.id}`)} className="flex min-w-0 flex-1 items-center gap-4 text-left">
                {t.coverMediaId ? (
                  <StoredImage mediaId={t.coverMediaId} className="size-20 shrink-0 rotate-[-3deg] rounded-md border-4 border-white shadow" />
                ) : (
                  <span className="grid size-20 shrink-0 place-items-center rounded-md bg-cream text-accent"><AirplaneTiltIcon className="size-8" /></span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-serif text-2xl italic">{t.title}</span>
                  <span className="block text-sm text-muted">{longDate(t.startDate)} to {longDate(t.endDate)}</span>
                </span>
              </button>
              <button
                aria-label={`Delete ${t.title}`}
                onClick={async () => {
                  if (!confirm(`Delete ${t.title} and all its photos from this device? This can't be undone.`)) return;
                  const d = await loadTrip(t.id);
                  if (d) await deleteTrip(d);
                  refresh();
                }}
                className="rounded-full p-2 text-muted opacity-60 hover:bg-accent/10 hover:text-accent group-hover:opacity-100"
              >
                <TrashIcon />
              </button>
            </div>
          ))
        )}
      </div>

      <div className="mt-6 rounded-2xl border border-dashed border-ink/20 p-4 text-center">
        <p className="text-sm text-muted">See it with a real trip: ten days in Bangkok, with plans, reviews, photos and the day the boats stopped.</p>
        <button disabled={!!seeding} onClick={seed} className="mt-3 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2 text-sm font-medium hover:border-accent/50 hover:text-accent disabled:opacity-60">
          {seeding ? <><SpinnerGapIcon className="animate-spin" /> {seeding}</> : "Open the Bangkok demo trip"}
        </button>
      </div>

      {storage && (
        <p className="mt-6 text-center text-xs text-muted">
          Everything is saved on this device: {bytes(storage.usage)} used{storage.quota ? ` of ${bytes(storage.quota)}` : ""}.{" "}
          {storage.persisted ? "The browser has agreed to keep it." : "The browser may clear it if space runs low."}
        </p>
      )}
    </div>
  );
}
