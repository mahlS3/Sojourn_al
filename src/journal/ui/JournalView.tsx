"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import type { Day, Trip } from "../types";
import { prettyDate } from "../time";
import { Thumb } from "./bits";
import { go } from "./hooks";
import UndatedView from "./UndatedView";

/** The Journal tab of a dated trip: each day's photos and words, then photos with no day yet. */
export default function JournalView({ trip, days }: { trip: Trip; days: Day[] }) {
  const media = useLiveQuery(
    async () => (await db().media.where("tripId").equals(trip.id).toArray()).filter((m) => !m.deleted && !m.deviceOnly && m.dayId),
    [trip.id],
  );
  if (!media) return null;
  const byDay = new Map<string, typeof media>();
  for (const m of media.sort((a, b) => (a.capturedLocal ?? "").localeCompare(b.capturedLocal ?? "") || a.createdAt - b.createdAt)) {
    const l = byDay.get(m.dayId!) ?? [];
    l.push(m);
    byDay.set(m.dayId!, l);
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="hidden font-serif text-3xl lg:block">Journal</h1>
        <p className="text-sm text-muted">Each day&apos;s photos and words. Tap a day to add to it.</p>
      </div>
      <ul className="space-y-3">
        {days.map((d, i) => {
          const photos = byDay.get(d.id) ?? [];
          return (
            <li key={d.id}>
              <button className="w-full rounded-2xl border border-ink/10 bg-card/80 p-3 text-left" onClick={() => go(`t/${trip.id}/d/${d.date}`)}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="font-medium">
                    Day {i + 1} · {prettyDate(d.date)}
                  </p>
                  <p className="text-xs text-muted">{photos.length ? `${photos.length} photo${photos.length > 1 ? "s" : ""}` : "No photos yet"}</p>
                </div>
                {d.threeWords && <p className="font-serif text-lg italic">{d.threeWords}</p>}
                {d.note && <p className="line-clamp-2 text-sm text-muted">{d.note}</p>}
                {photos.length > 0 && (
                  <div className="mt-2 flex gap-1.5 overflow-hidden">
                    {photos.slice(0, 5).map((m) => (
                      <Thumb key={m.id} mediaId={m.id} className="h-16 w-16 shrink-0 rounded-lg" />
                    ))}
                  </div>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <UndatedView trip={trip} days={days} />
    </div>
  );
}
