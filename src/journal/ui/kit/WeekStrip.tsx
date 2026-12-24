"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { addDays, dateParts, MONTH_LONG } from "../../time";
import type { Day } from "../../types";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

/** Monday of the week a date falls in. */
function mondayOf(date: string) {
  const wd = (dateParts(date).wd + 6) % 7; // 0 = Monday
  return addDays(date, -wd);
}

/**
 * The trip's days a week at a time, after Mahlet's calendar picture (23 Dec): the month in serif
 * with arrows to move a week, weekday letters over numbers, the chosen day in a mauve circle that
 * slides between days (Motion layoutId). Days outside the trip are faded and can't be picked;
 * a dot marks days that already have plans.
 */
export function WeekStrip({
  days,
  current,
  today,
  filled,
  onPick,
}: {
  days: Day[];
  current?: string | null;
  today?: string;
  filled?: Set<string>;
  onPick: (d: Day) => void;
}) {
  const first = days[0]?.date;
  const last = days[days.length - 1]?.date;
  const anchor =
    current ??
    (today && first && last && today >= first && today <= last ? today : first);
  const [week, setWeek] = useState(() => (anchor ? mondayOf(anchor) : null));
  // The week follows the chosen day, so the arrows (which move a day) can cross into the next week.
  const [seen, setSeen] = useState(current);
  if (current !== seen) {
    setSeen(current);
    if (current) setWeek(mondayOf(current));
  }
  if (!week || !first || !last) return null;
  const byDate = new Map(days.map((d) => [d.date, d]));
  const dates = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const mid = dateParts(dates[3]);
  // The arrows move one day (Mahlet, 24 Dec); with no day chosen yet they move a week.
  const at = current ? days.findIndex((d) => d.date === current) : -1;
  const canBack = at >= 0 ? at > 0 : mondayOf(first) < week;
  const canNext = at >= 0 ? at < days.length - 1 : addDays(week, 7) <= last;
  const back = () => (at >= 0 ? onPick(days[at - 1]) : setWeek(addDays(week, -7)));
  const next = () => (at >= 0 ? onPick(days[at + 1]) : setWeek(addDays(week, 7)));
  return (
    <div className="px-4 pt-1 pb-3">
      <div className="mb-2 flex items-center justify-between">
        <p
          className="font-serif text-[1.35rem] leading-none"
          style={{ color: "var(--sj-trips-fg)" }}
        >
          {MONTH_LONG[mid.mo]}
          {mid.y !== new Date().getFullYear() && (
            <span className="ml-2 text-lg text-muted">{mid.y}</span>
          )}
        </p>
        <div className="flex">
          <button
            type="button"
            className="grid h-12 w-12 place-items-center rounded-full disabled:opacity-25"
            disabled={!canBack}
            onClick={back}
            aria-label={at >= 0 ? "Previous day" : "Previous week"}
          >
            <CaretLeftIcon size={18} />
          </button>
          <button
            type="button"
            className="grid h-12 w-12 place-items-center rounded-full disabled:opacity-25"
            disabled={!canNext}
            onClick={next}
            aria-label={at >= 0 ? "Next day" : "Next week"}
          >
            <CaretRightIcon size={18} />
          </button>
        </div>
      </div>
      <ol className="grid grid-cols-7 text-center">
        {dates.map((date, i) => {
          const d = byDate.get(date);
          const on = date === current;
          return (
            <li key={date}>
              <button
                type="button"
                disabled={!d}
                onClick={() => d && onPick(d)}
                aria-current={on ? "date" : undefined}
                aria-label={
                  d
                    ? `${MONTH_LONG[dateParts(date).mo]} ${dateParts(date).d}`
                    : undefined
                }
                className="flex w-full flex-col items-center gap-1 disabled:opacity-25"
              >
                <span className="text-[11px] text-muted">{LETTERS[i]}</span>
                <span className="relative grid h-10 w-10 place-items-center">
                  {on && (
                    <motion.span
                      layoutId="week-strip-dot"
                      className="absolute inset-0 rounded-full bg-[var(--sj-accent)]"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  )}
                  <span
                    className={`relative font-serif text-[16px] tabular-nums ${on ? "text-[var(--sj-accent-fg)]" : date === today ? "underline decoration-[var(--sj-accent)] underline-offset-4" : ""}`}
                  >
                    {dateParts(date).d}
                  </span>
                </span>
                <span
                  className={`h-1 w-1 rounded-full ${d && filled?.has(d.id) && !on ? "bg-[var(--sj-olive)]" : "bg-transparent"}`}
                  aria-hidden
                />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
