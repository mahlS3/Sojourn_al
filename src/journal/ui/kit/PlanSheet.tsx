"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { db, patch } from "../../db";
import { dateParts, MONTH_SHORT, WEEKDAY_SHORT } from "../../time";
import { isBucketList } from "../../trip";
import type { Item, Trip } from "../../types";
import { btnGhost, btnPrimary } from "../bits";
import { BottomSheet } from "./BottomSheet";

/** Rough times to pick from, so nobody has to wrestle a time field. "Any time" leaves it open. */
const TIMES: { label: string; t: string | null }[] = [
  { label: "Any time", t: null },
  { label: "Morning", t: "09:00" },
  { label: "Lunch", t: "12:30" },
  { label: "Afternoon", t: "15:00" },
  { label: "Evening", t: "19:00" },
  { label: "Night", t: "21:30" },
];

/**
 * Saved to plan (Mahlet, 23 Dec): put a saved idea on a day of the trip, at a rough time.
 * A trip with dates shows its days; a bucket list (no dates yet) shows Day 1, Day 2… which become
 * real days once dates are added. Taking it off the plan sends it back to saved.
 */
export function PlanSheet({
  trip,
  item,
  onClose,
  preset,
}: {
  trip: Trip;
  item: Item | null;
  onClose: () => void;
  /** The day it was fetched into, from the Itinerary's Add from saved. */
  preset?: { dayId?: string | null; rough?: number | null };
}) {
  const bucket = isBucketList(trip);
  const days = useLiveQuery(
    async () =>
      (await db().days.where("tripId").equals(trip.id).toArray())
        .filter((d) => !d.deleted)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [trip.id],
  );
  const [dayId, setDayId] = useState<string | null>(null);
  const [rough, setRough] = useState<number | null>(null);
  const [time, setTime] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const roughCount = Math.max(7, (item?.roughDay ?? preset?.rough ?? 0) + 1);

  const pickedDay = dayId ?? preset?.dayId ?? item?.dayId ?? null;
  const pickedRough = rough ?? preset?.rough ?? item?.roughDay ?? null;
  const pickedTime = time === undefined ? (item?.startTime ?? null) : time;
  const onPlan = !!(item?.dayId || item?.roughDay);
  const ready = bucket ? pickedRough != null : pickedDay != null;

  const close = () => {
    setDayId(null);
    setRough(null);
    setTime(undefined);
    setBusy(false);
    onClose();
  };

  async function save() {
    if (!item || !ready) return;
    setBusy(true);
    await patch(
      "items",
      item.id,
      bucket
        ? { roughDay: pickedRough, startTime: pickedTime, status: "planned" }
        : { dayId: pickedDay, startTime: pickedTime, status: "planned" },
    );
    close();
  }
  async function unplan() {
    if (!item) return;
    setBusy(true);
    await patch("items", item.id, {
      dayId: null,
      roughDay: null,
      startTime: null,
      status: "idea",
    });
    close();
  }

  const chip = (on: boolean) =>
    `flex min-h-12 shrink-0 flex-col items-center justify-center rounded-2xl border px-3 text-sm transition ${
      on
        ? "border-transparent bg-[var(--sj-accent)] text-[var(--sj-accent-fg)]"
        : "border-ink/15 bg-white"
    }`;

  return (
    <BottomSheet
      open={!!item}
      onOpenChange={(o) => !o && close()}
      title={item ? `Plan ${item.title}` : "Plan"}
      description="Pick a day and a rough time"
    >
      <div className="space-y-5">
        <div>
          <p className="mb-1.5 text-sm font-medium">Day</p>
          <div
            role="radiogroup"
            aria-label="Day"
            className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {bucket
              ? Array.from({ length: roughCount }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={pickedRough === n}
                    onClick={() => setRough(n)}
                    className={`${chip(pickedRough === n)} min-w-16`}
                  >
                    Day {n}
                  </button>
                ))
              : days?.map((d) => {
                  const p = dateParts(d.date);
                  const on = pickedDay === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setDayId(d.id)}
                      className={`${chip(on)} min-w-16 py-1.5`}
                    >
                      <span className="text-[11px] opacity-75">
                        {WEEKDAY_SHORT[p.wd]}
                      </span>
                      <span className="font-serif text-lg leading-tight">
                        {p.d}
                      </span>
                      <span className="text-[11px] opacity-75">
                        {MONTH_SHORT[p.mo]}
                      </span>
                    </button>
                  );
                })}
          </div>
          {bucket && (
            <p className="mt-1.5 text-xs text-muted">
              No dates yet, so plan by day number. They line up with real days
              once you add dates.
            </p>
          )}
        </div>
        <div>
          <p className="mb-1.5 text-sm font-medium">Time</p>
          <div
            role="radiogroup"
            aria-label="Time"
            className="flex flex-wrap gap-2"
          >
            {TIMES.map((x) => (
              <button
                key={x.label}
                type="button"
                role="radio"
                aria-checked={pickedTime === x.t}
                onClick={() => setTime(x.t)}
                className={chip(pickedTime === x.t)}
              >
                {x.label}
                {x.t && <span className="text-[11px] opacity-75">{x.t}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-3">
          {onPlan && (
            <button
              type="button"
              className={btnGhost}
              onClick={unplan}
              disabled={busy}
            >
              Back to saved
            </button>
          )}
          <button
            type="button"
            className={`${btnPrimary} flex-1`}
            onClick={save}
            disabled={busy || !ready}
          >
            {onPlan ? "Move it" : "Add to plan"}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
