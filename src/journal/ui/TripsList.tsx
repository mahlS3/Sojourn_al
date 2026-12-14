"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Settings, Sparkles } from "lucide-react";
import { useState } from "react";
import { db } from "../db";
import { createTrip, guessTimeZone, loadBangkokTestTrip } from "../trip";
import { prettyDate, todayIn, addDays } from "../time";
import { Sheet, Thumb, btnGhost, btnPrimary, input, label } from "./bits";
import { go } from "./hooks";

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
  const trips = useLiveQuery(async () =>
    (await db().trips.toArray()).filter((t) => !t.deleted).sort((a, b) => b.startDate.localeCompare(a.startDate)),
  );
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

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
    <main className="mx-auto min-h-dvh max-w-md px-5 pb-28 pt-8">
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
        <div className="rounded-2xl border border-dashed border-ink/20 bg-white/50 p-6 text-center">
          <p className="font-serif text-2xl">No trips yet</p>
          <p className="mt-2 text-muted">Start one for where you&apos;re going, or load the Bangkok test trip to try things out.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {trips.map((t, i) => (
            <li key={t.id}>
              <button
                onClick={() => go(`t/${t.id}`)}
                className={`flex w-full items-center gap-4 rounded-2xl border border-ink/10 bg-white/70 p-4 text-left shadow-sm transition hover:bg-white ${i % 2 ? "rotate-[0.4deg]" : "-rotate-[0.4deg]"}`}
              >
                {t.coverMediaId ? (
                  <Thumb mediaId={t.coverMediaId} className="h-16 w-16 rounded-lg" />
                ) : (
                  <div className="grid h-16 w-16 place-items-center rounded-lg bg-[#efe6d2] font-serif text-2xl">
                    {t.title.slice(0, 1)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-serif text-2xl">{t.title}</p>
                  <p className="text-sm text-muted">
                    {prettyDate(t.startDate, false)} – {prettyDate(t.endDate, false)}
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex flex-col gap-3">
        <button className={btnPrimary} onClick={() => setOpen(true)}>
          <Plus size={18} /> New trip
        </button>
        {!trips?.some((t) => t.title === "Bangkok" && t.startDate === "2026-12-01") && (
          <button className={btnGhost} onClick={loadTest} disabled={busy}>
            <Sparkles size={16} /> {busy ? "Loading…" : "Load the Bangkok test trip"}
          </button>
        )}
      </div>

      <NewTripSheet open={open} onClose={() => setOpen(false)} />
    </main>
  );
}

function NewTripSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const here = guessTimeZone();
  const today = todayIn(here);
  const [title, setTitle] = useState("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(addDays(today, 6));
  const [tz, setTz] = useState(here);
  const [home, setHome] = useState(here);
  const [currency, setCurrency] = useState("USD");
  const [err, setErr] = useState("");
  const zones = allZones();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setErr("Give the trip a name.");
    if (end < start) return setErr("The end date is before the start date.");
    const t = await createTrip({ title, startDate: start, endDate: end, timeZone: tz, homeTimeZone: home, currency });
    onClose();
    go(`t/${t.id}`);
  }

  return (
    <Sheet open={open} onClose={onClose} title="New trip">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={label} htmlFor="tt">Where to?</label>
          <input id="tt" className={input} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lisbon" autoFocus />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="ts">First day</label>
            <input id="ts" type="date" className={input} value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="te">Last day</label>
            <input id="te" type="date" className={input} value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="tz">Time zone there</label>
          <select id="tz" className={input} value={tz} onChange={(e) => setTz(e.target.value)}>
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="th">Home time zone</label>
            <select id="th" className={input} value={home} onChange={(e) => setHome(e.target.value)}>
              {zones.map((z) => (
                <option key={z}>{z}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={label} htmlFor="tc">Currency</label>
            <input
              id="tc"
              className={input}
              value={currency}
              maxLength={3}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            />
          </div>
        </div>
        {err && <p className="text-sm text-red-700">{err}</p>}
        <button className={`${btnPrimary} w-full`} type="submit">
          Start the trip
        </button>
      </form>
    </Sheet>
  );
}
