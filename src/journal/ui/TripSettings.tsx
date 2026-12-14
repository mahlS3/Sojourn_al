"use client";

import { useState } from "react";
import { db, patch, remove } from "../db";
import { download, exportJson } from "../export";
import { syncDays } from "../trip";
import type { Trip } from "../types";
import { btnGhost, btnPrimary, input, label } from "./bits";
import { go } from "./hooks";
import { allZones } from "./TripsList";

export default function TripSettings({ trip }: { trip: Trip }) {
  const [title, setTitle] = useState(trip.title);
  const [start, setStart] = useState(trip.startDate);
  const [end, setEnd] = useState(trip.endDate);
  const [tz, setTz] = useState(trip.timeZone);
  const [home, setHome] = useState(trip.homeTimeZone ?? trip.timeZone);
  const [currency, setCurrency] = useState(trip.currency);
  const [msg, setMsg] = useState("");
  const zones = allZones();

  async function saveIt(e: React.FormEvent) {
    e.preventDefault();
    if (end < start) return setMsg("The end date is before the start date.");
    const next = await patch("trips", trip.id, {
      title: title.trim() || trip.title,
      startDate: start,
      endDate: end,
      timeZone: tz,
      homeTimeZone: home,
      currency,
    });
    if (!next) return;
    await syncDays(next);
    // Days that fell outside the new dates: drop the empty ones, keep any with things on them.
    const d = db();
    const days = (await d.days.where("tripId").equals(trip.id).toArray()).filter((x) => !x.deleted);
    let kept = 0;
    for (const day of days) {
      if (day.date >= start && day.date <= end) continue;
      const [items, media] = await Promise.all([
        d.items.where("dayId").equals(day.id).filter((x) => !x.deleted).count(),
        d.media.where("dayId").equals(day.id).filter((x) => !x.deleted).count(),
      ]);
      if (items + media === 0 && !day.note && !day.title && !day.threeWords) await remove("days", day.id);
      else kept++;
    }
    setMsg(kept ? `Saved. ${kept} day${kept > 1 ? "s" : ""} outside the new dates still had things on them, so I kept them.` : "Saved.");
  }

  return (
    <form onSubmit={saveIt} className="space-y-4">
      <h1 className="font-serif text-3xl">Trip settings</h1>
      <div>
        <label className={label} htmlFor="st">Name</label>
        <input id="st" className={input} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="ss">First day</label>
          <input id="ss" type="date" className={input} value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="se">Last day</label>
          <input id="se" type="date" className={input} value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="sz">Time zone there</label>
        <select id="sz" className={input} value={tz} onChange={(e) => setTz(e.target.value)}>
          {zones.map((z) => (
            <option key={z}>{z}</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="sh">Home time zone</label>
          <select id="sh" className={input} value={home} onChange={(e) => setHome(e.target.value)}>
            {zones.map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="sc">Currency</label>
          <input id="sc" className={input} value={currency} maxLength={3} onChange={(e) => setCurrency(e.target.value.toUpperCase())} />
        </div>
      </div>
      <p className="text-xs text-muted">Changing the time zone doesn&apos;t move photos you already added. Their times stay as they were read.</p>
      {msg && <p className="text-sm">{msg}</p>}
      <button className={`${btnPrimary} w-full`} type="submit">
        Save
      </button>

      <div className="space-y-3 border-t border-ink/10 pt-6">
        <button
          type="button"
          className={`${btnGhost} w-full`}
          onClick={async () => download(await exportJson(trip.id), `${trip.title.replace(/\W+/g, "-").toLowerCase()}-sojournal.json`)}
        >
          Download this trip as a file
        </button>
        <button
          type="button"
          className="w-full py-2 text-sm text-red-700"
          onClick={async () => {
            if (!confirm(`Delete ${trip.title} from this phone? Its photos and notes go too.`)) return;
            const d = db();
            for (const t of ["days", "items", "places", "reviews", "costs", "media", "mediaLinks", "pinnedNotes"] as const) {
              const ids = (await d.table(t).where("tripId").equals(trip.id).primaryKeys()) as string[];
              for (const id of ids) await remove(t, id);
            }
            const mediaIds = (await d.media.where("tripId").equals(trip.id).primaryKeys()) as string[];
            await d.blobs.where("mediaId").anyOf(mediaIds).delete();
            await remove("trips", trip.id);
            go("", true);
          }}
        >
          Delete this trip
        </button>
      </div>
    </form>
  );
}
