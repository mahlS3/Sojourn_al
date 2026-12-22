"use client";

import { useState } from "react";
import { db, patch, remove } from "../db";
import { download, exportJson } from "../export";
import { isBucketList, setTripDates, syncDays } from "../trip";
import { addDays, todayIn } from "../time";
import type { Trip } from "../types";
import { btnGhost, btnPrimary, input, label } from "./bits";
import DateRangeField from "./DateRangeField";
import { go } from "./hooks";
import { CategoryPicker } from "./Panels";
import { CurrencySelect, ZoneSelect } from "./Pickers";

export default function TripSettings({ trip }: { trip: Trip }) {
  const bucket = isBucketList(trip);
  const [title, setTitle] = useState(trip.title);
  const [addingDates, setAddingDates] = useState(false);
  const [start, setStart] = useState(trip.startDate || todayIn(trip.timeZone));
  const [end, setEnd] = useState(trip.endDate || addDays(todayIn(trip.timeZone), 6));
  const [tz, setTz] = useState(trip.timeZone);
  const [home, setHome] = useState(trip.homeTimeZone ?? trip.timeZone);
  const [currency, setCurrency] = useState(trip.currency);
  const [msg, setMsg] = useState("");

  async function saveIt(e: React.FormEvent) {
    e.preventDefault();
    const withDates = !bucket || addingDates;
    if (withDates && end < start) return setMsg("The end date is before the start date.");
    const next = await patch("trips", trip.id, {
      title: title.trim() || trip.title,
      ...(bucket ? {} : { startDate: start, endDate: end }),
      timeZone: tz,
      homeTimeZone: home,
      currency,
    });
    if (!next) return;
    if (bucket) {
      if (!addingDates) return setMsg("Saved.");
      // The bucket list becomes a real trip: ideas with a rough day move onto those days.
      await setTripDates(next, start, end);
      setMsg("Saved. The trip has dates now, and ideas with a rough day are on those days.");
      return go(`t/${trip.id}`, true);
    }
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
    <div className="space-y-8">
    <form onSubmit={saveIt} className="space-y-4">
      <h1 className="hidden font-serif text-3xl lg:block">Trip settings</h1>
      <div>
        <label className={label} htmlFor="st">Name</label>
        <input id="st" className={input} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      {bucket && !addingDates ? (
        <div className="rounded-2xl border border-ink/10 bg-card p-4">
          <p className="text-sm">This is a bucket list, with no dates yet.</p>
          <button type="button" className={`${btnGhost} mt-3`} onClick={() => setAddingDates(true)}>
            Add dates
          </button>
        </div>
      ) : (
        <DateRangeField
          start={start}
          end={end}
          onChange={(a, b) => {
            setStart(a);
            setEnd(b);
          }}
        />
      )}
      <div>
        <label className={label} htmlFor="sz">Time zone there</label>
        <ZoneSelect id="sz" value={tz} onChange={setTz} country={trip.destination?.countryCode ?? null} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="sh">Home time zone</label>
          <ZoneSelect id="sh" value={home} onChange={setHome} />
        </div>
        <div>
          <label className={label} htmlFor="sc">Currency</label>
          <CurrencySelect id="sc" value={currency} onChange={setCurrency} />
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
          className="w-full py-2 text-sm text-accent"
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
    <section className="space-y-3 rounded-2xl border border-ink/10 bg-card p-4">
      <h2 className="font-serif text-2xl">Categories</h2>
      <CategoryPicker value={trip.categories} onSave={(ids) => void patch("trips", trip.id, { categories: ids })} />
    </section>
    </div>
  );
}
