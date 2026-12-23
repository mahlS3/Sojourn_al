"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import { useState } from "react";
import { CaretLeftIcon, CaretRightIcon, PlusIcon } from "@phosphor-icons/react";
import { db } from "../db";
import type { Item, Trip } from "../types";
import { AddFromSavedButton, ItemRow } from "./DayView";
import { go, usePlaces } from "./hooks";
import { AddFromSaved, PlanSheet } from "./kit";

/**
 * The Itinerary of a bucket list (Mahlet, 23 Dec): no dates yet, so Day 1, Day 2… in the same
 * look as a dated trip's day plan (strip on top, timeline below). It replaces the old Rough days
 * view on the Saved page. Saves come in from the Saved page's bookmark or from Add from saved here;
 * once the trip gets dates, Day 1 becomes its first day.
 */
export default function RoughDayView({ trip, n }: { trip: Trip; n: number }) {
  const items = useLiveQuery(
    async () =>
      (await db().items.where("tripId").equals(trip.id).toArray()).filter(
        (i) => !i.deleted && i.roughDay,
      ),
    [trip.id],
  );
  const places = usePlaces(trip.id);
  const [fetching, setFetching] = useState(false);
  const [planning, setPlanning] = useState<Item | null>(null);
  const [extra, setExtra] = useState(0);
  if (!items) return null;

  const most = Math.max(0, ...items.map((i) => i.roughDay ?? 0));
  const count = Math.max(3, most, n) + extra;
  const day = items
    .filter((i) => i.roughDay === n)
    .sort((a, b) => (a.startTime ?? "99").localeCompare(b.startTime ?? "99"));
  const has = (d: number) => items.some((i) => i.roughDay === d);
  const to = (d: number) => go(`t/${trip.id}/days/${d}`, true);

  return (
    <div style={{ color: "var(--sj-trips-fg)" }}>
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-[1.9rem] leading-tight">Day {n}</h2>
        <div className="flex">
          <button
            className="grid h-12 w-12 place-items-center rounded-full disabled:opacity-30"
            onClick={() => to(n - 1)}
            disabled={n <= 1}
            aria-label="Day before"
          >
            <CaretLeftIcon size={20} />
          </button>
          <button
            className="grid h-12 w-12 place-items-center rounded-full"
            onClick={() => to(n + 1)}
            aria-label="Next day"
          >
            <CaretRightIcon size={20} />
          </button>
        </div>
      </div>
      <p className="text-sm" style={{ color: "var(--sj-trips-fg-soft)" }}>
        No dates yet. Day 1 becomes the first day once you add them.
      </p>

      {/* Day strip, like the week strip on dated trips. */}
      <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {Array.from({ length: count }, (_, k) => k + 1).map((d) => (
          <button
            key={d}
            onClick={() => to(d)}
            aria-label={`Day ${d}`}
            aria-current={d === n ? "date" : undefined}
            className="relative grid h-12 w-12 shrink-0 place-items-center text-[15px] font-semibold tabular-nums"
          >
            {d === n && (
              <motion.span
                layoutId="rough-day-dot"
                className="absolute inset-0 rounded-full bg-[var(--sj-accent)]"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className={`relative ${d === n ? "text-[var(--sj-accent-fg)]" : ""}`}>{d}</span>
            {has(d) && d !== n && (
              <span
                className="absolute bottom-1 h-1 w-1 rounded-full"
                style={{ background: "var(--sj-olive)" }}
                aria-hidden
              />
            )}
          </button>
        ))}
        <button
          onClick={() => {
            setExtra((e) => e + 1);
            to(count + 1);
          }}
          aria-label="Add a day"
          className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-dashed"
          style={{ borderColor: "var(--sj-olive)", color: "var(--sj-olive)" }}
        >
          <PlusIcon size={16} weight="bold" />
        </button>
      </div>

      {day.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-white p-6 text-center text-[15px] shadow-[0_8px_20px_-14px_rgba(23,43,70,0.55)]" style={{ color: "var(--sj-trips-fg-soft)" }}>
          Nothing on Day {n} yet. Add something from your saves below, or tap
          the bookmark on any save.
        </p>
      ) : (
        <ol className="relative mt-2">
          {day.map((i) => (
            <ItemRow
              key={i.id}
              trip={trip}
              item={i}
              place={i.placeId ? places.get(i.placeId) : undefined}
              photos={[]}
            />
          ))}
        </ol>
      )}

      <AddFromSavedButton onClick={() => setFetching(true)} />
      <AddFromSaved
        trip={trip}
        open={fetching}
        dayLabel={`Day ${n}`}
        onClose={() => setFetching(false)}
        onPick={(i) => {
          setFetching(false);
          setPlanning(i);
        }}
      />
      <PlanSheet
        trip={trip}
        item={planning}
        preset={{ rough: n }}
        onClose={() => setPlanning(null)}
      />
    </div>
  );
}
