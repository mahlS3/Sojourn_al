"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Check } from "lucide-react";
import { useState } from "react";
import { db, remove } from "../db";
import { setPhotoDay } from "../media";
import { prettyDate, timeOf } from "../time";
import type { Day, Media, Trip } from "../types";
import { Thumb } from "./bits";

/**
 * Photos with no trustworthy date (chat-app saves, screenshots, scans).
 * Pick some, then tap a day (or drag onto a day on a computer).
 */
export default function UndatedView({ trip, days }: { trip: Trip; days: Day[] }) {
  const media = useLiveQuery(
    async () =>
      (await db().media.where("tripId").equals(trip.id).toArray())
        .filter((m) => !m.deleted && !m.dayId && !m.deviceOnly)
        .sort((a, b) => a.createdAt - b.createdAt),
    [trip.id],
  );
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  if (!media) return null;

  const toggle = (id: string) =>
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  async function placeOn(day: Day, ids: string[]) {
    setBusy(true);
    try {
      for (const id of ids) {
        const m = media!.find((x) => x.id === id);
        if (m) await setPhotoDay(m, day.id, day.date, null);
      }
      setPicked(new Set());
    } finally {
      setBusy(false);
    }
  }

  async function applySuggestion(m: Media) {
    if (!m.suggestion) return;
    const date = m.suggestion.slice(0, 10);
    const day = days.find((d) => d.date === date);
    if (day) await setPhotoDay(m, day.id, date, m.suggestion);
  }

  const withSuggestion = media.filter((m) => m.suggestion && days.some((d) => d.date === m.suggestion!.slice(0, 10)));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-3xl">Undated photos</h1>
        <p className="text-sm text-muted">
          These came without a date, often from WhatsApp or screenshots. I never guess a day for them. Pick photos, then tap a day.
        </p>
      </div>

      {media.length === 0 && (
        <p className="rounded-2xl border border-dashed border-ink/20 p-6 text-center text-muted">Every photo has a day.</p>
      )}

      {withSuggestion.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3 text-sm">
          <p>
            {withSuggestion.length} photo{withSuggestion.length > 1 ? "s have" : " has"} a file date inside the trip. File dates are often the
            day it was saved, not taken, so check before using them.
          </p>
          <button
            className="mt-2 rounded-full border border-amber-400 bg-white px-3 py-1.5"
            onClick={async () => {
              for (const m of withSuggestion) await applySuggestion(m);
            }}
          >
            Use the file dates
          </button>
        </div>
      )}

      {media.length > 0 && (
        <div className="grid grid-cols-3 gap-1.5">
          {media.map((m) => {
            const on = picked.has(m.id);
            return (
              <button
                key={m.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", JSON.stringify(on ? [...picked] : [m.id]))}
                onClick={() => toggle(m.id)}
                className={`relative overflow-hidden rounded-md ${on ? "ring-4 ring-accent" : ""}`}
                aria-pressed={on}
                aria-label={m.fileName}
              >
                <Thumb mediaId={m.id} className="aspect-square w-full" />
                {on && (
                  <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-accent text-white">
                    <Check size={14} />
                  </span>
                )}
                {m.suggestion && (
                  <span className="absolute bottom-1 left-1 rounded bg-black/50 px-1 text-[10px] text-white">
                    file: {prettyDate(m.suggestion.slice(0, 10), false)} {timeOf(m.suggestion)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {media.length > 0 && (
        <div className="sticky bottom-24 rounded-2xl border border-ink/10 bg-paper/95 p-3 shadow-lg backdrop-blur">
          <p className="mb-2 text-sm">
            {picked.size ? `Put ${picked.size} photo${picked.size > 1 ? "s" : ""} on:` : "Tap photos to pick them, or drag one onto a day."}
          </p>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {days.map((d, i) => (
              <button
                key={d.id}
                disabled={busy || picked.size === 0}
                onClick={() => placeOn(d, [...picked])}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  try {
                    const ids = JSON.parse(e.dataTransfer.getData("text/plain"));
                    if (Array.isArray(ids)) placeOn(d, ids.map(String));
                  } catch {
                    /* not ours */
                  }
                }}
                className="shrink-0 rounded-xl border border-ink/10 bg-white px-3 py-1.5 text-center disabled:opacity-60"
              >
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted">Day {String(i + 1).padStart(2, "0")}</span>
                <span className="block text-sm">{prettyDate(d.date, false)}</span>
              </button>
            ))}
          </div>
          {picked.size > 0 && (
            <div className="mt-3 flex gap-2">
              <button className="text-sm text-muted" onClick={() => setPicked(new Set())}>
                Clear
              </button>
              <button
                className="ml-auto text-sm text-red-700"
                onClick={async () => {
                  if (!confirm(`Remove ${picked.size} photo${picked.size > 1 ? "s" : ""} from this trip?`)) return;
                  for (const id of picked) await remove("media", id);
                  setPicked(new Set());
                }}
              >
                Remove from trip
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
