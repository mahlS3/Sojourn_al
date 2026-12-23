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
  if (!week || !first || !last) return null;
  const byDate = new Map(days.map((d) => [d.date, d]));
  const dates = Array.from({ length: 7 }, (_, i) => addDays(week, i));
  const mid = dateParts(dates[3]);
  const canBack = mondayOf(first) < week;
  const canNext = addDays(week, 7) <= last;
  return (
    <div className="px-4 pt-1 pb-3">
      <div className="mb-2 flex items-center justify-between">
        <p
          className="font-serif text-[1.65rem] leading-none"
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
            onClick={() => setWeek(addDays(week, -7))}
            aria-label="Previous week"
          >
            <CaretLeftIcon size={18} />
          </button>
          <button
            type="button"
            className="grid h-12 w-12 place-items-center rounded-full disabled:opacity-25"
            disabled={!canNext}
            onClick={() => setWeek(addDays(week, 7))}
            aria-label="Next week"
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
                <span className="relative grid h-11 w-11 place-items-center">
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
                    className={`relative font-serif text-lg tabular-nums ${on ? "text-[var(--sj-accent-fg)]" : date === today ? "underline decoration-[var(--sj-accent)] underline-offset-4" : ""}`}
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
