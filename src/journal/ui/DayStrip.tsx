"use client";

import type { ButtonHTMLAttributes, RefObject } from "react";
import { dateParts, MONTH_SHORT, prettyDate, WEEKDAY_SHORT } from "../time";
import type { Day } from "../types";

/**
 * The row of days, drawn like dates written in a journal margin:
 * weekday in handwriting, a big serif number, the month in typewriter.
 * The chosen day gets an inked, slightly tilted stamp; today gets a red underline;
 * a small dot means something is already on that day.
 */
export default function DayStrip({
  days,
  current,
  today,
  filled,
  onPick,
  disabled,
  extra,
  stripRef,
  tone = "header",
}: {
  days: Day[];
  current?: string | null;
  today?: string;
  filled?: Set<string>;
  onPick: (d: Day) => void;
  disabled?: boolean;
  extra?: (d: Day) => ButtonHTMLAttributes<HTMLButtonElement>;
  stripRef?: RefObject<HTMLDivElement | null>;
  tone?: "header" | "panel";
}) {
  return (
    <div
      ref={stripRef}
      className={`no-scrollbar flex gap-0.5 overflow-x-auto ${tone === "header" ? "px-2 pb-2 pt-1" : "-mx-1 px-1"}`}
    >
      {days.map((d, i) => {
        const p = dateParts(d.date);
        const on = d.date === current;
        const isToday = d.date === today;
        const showMonth = i === 0 || p.d === 1;
        return (
          <button
            key={d.id}
            type="button"
            data-date={d.date}
            disabled={disabled}
            aria-label={`Day ${i + 1}, ${prettyDate(d.date)}${isToday ? ", today" : ""}`}
            aria-current={on ? "date" : undefined}
            onClick={() => onPick(d)}
            {...extra?.(d)}
            className="group relative flex w-[54px] shrink-0 flex-col items-center rounded-xl pb-1 pt-1 transition active:scale-95 disabled:opacity-45"
          >
            <span
              className={`font-hand text-[17px] leading-none lowercase ${isToday ? "text-accent" : "text-muted"}`}
            >
              {isToday ? "today" : WEEKDAY_SHORT[p.wd].toLowerCase()}
            </span>
            <span className="relative mt-0.5 grid h-10 w-10 place-items-center">
              {on && (
                <svg
                  viewBox="0 0 40 40"
                  className="absolute inset-0 -rotate-6 drop-shadow-sm"
                  aria-hidden
                >
                  <path
                    d="M20 2.5c9.8-.3 17.6 7.4 17.4 17.6-.2 9.6-8.4 17.6-18 17.4C9.7 37.3 2.4 29.6 2.6 20 2.8 10.2 10.6 2.8 20 2.5Z"
                    className="fill-ink"
                  />
                  <path
                    d="M8 9.5c3.6-4.1 9.6-6.3 15.2-5.4"
                    fill="none"
                    stroke="var(--paper)"
                    strokeOpacity=".35"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </svg>
              )}
              {!on && (
                <span className="absolute inset-1 rounded-full border border-transparent transition group-hover:border-ink/15" />
              )}
              <span
                className={`relative font-serif text-[22px] leading-none tabular-nums ${on ? "text-paper" : "text-ink"}`}
              >
                {p.d}
              </span>
            </span>
            <span className="mt-0.5 font-type text-[9px] uppercase tracking-[0.18em] text-muted">
              {showMonth || on
                ? MONTH_SHORT[p.mo]
                : `d${String(i + 1).padStart(2, "0")}`}
            </span>
            <span className="mt-1 flex h-1.5 items-center gap-1">
              {filled?.has(d.id) && (
                <span className="h-1 w-1 rounded-full bg-ink/45" />
              )}
            </span>
            {isToday && (
              <svg
                viewBox="0 0 40 6"
                className="absolute left-1/2 top-[15px] w-8 -translate-x-1/2"
                aria-hidden
              >
                <path
                  d="M1 4c8-3 15-3 22-1.4S35 4 39 2"
                  fill="none"
                  className="stroke-accent"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}
