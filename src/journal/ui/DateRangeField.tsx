"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import {
  addDays,
  dateParts,
  daysInclusive,
  MONTH_LONG,
  MONTH_SHORT,
  todayIn,
  WEEKDAY_SHORT,
} from "../time";
import { btnPrimary, Sheet } from "./bits";

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function niceDate(date: string, withYear = false) {
  const p = dateParts(date);
  return `${WEEKDAY_SHORT[p.wd]} ${p.d} ${MONTH_SHORT[p.mo]}${withYear ? ` ${p.y}` : ""}`;
}

/**
 * A trip's dates as one field. Tapping it opens a calendar sheet in the journal's style:
 * tap the first day, then the last day. The range shows as a soft wash with inked ends.
 */
export default function DateRangeField({
  start,
  end,
  onChange,
  label = "Dates",
}: {
  start: string;
  end: string;
  onChange: (start: string, end: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const n = end >= start ? daysInclusive(start, end) : 0;
  const sameYear = dateParts(start).y === dateParts(end).y;

  return (
    <div>
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted">
        {label}
      </span>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-2xl border border-ink/15 bg-card px-4 py-3 text-left transition hover:border-ink/30"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2 font-serif text-lg leading-tight">
            {niceDate(start, !sameYear)}
            <span className="font-hand text-xl text-muted">to</span>
            {niceDate(end, true)}
          </span>
        </span>
        <span className="shrink-0 rounded-full border border-ink/15 px-2.5 py-0.5 font-type text-[11px] uppercase tracking-wider text-muted">
          {n} {n === 1 ? "day" : "days"}
        </span>
      </button>
      {open && (
        <RangeSheet
          start={start}
          end={end}
          onClose={() => setOpen(false)}
          onDone={(s, e) => {
            onChange(s, e);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function RangeSheet({
  start,
  end,
  onClose,
  onDone,
}: {
  start: string;
  end: string;
  onClose: () => void;
  onDone: (s: string, e: string) => void;
}) {
  const [s, setS] = useState(start);
  const [e, setE] = useState<string | null>(end);
  const [view, setView] = useState(() => {
    const p = dateParts(start);
    return { y: p.y, m: p.mo };
  });
  const today = todayIn(Intl.DateTimeFormat().resolvedOptions().timeZone);

  function tap(d: string) {
    if (e !== null) {
      // Starting a new range.
      setS(d);
      setE(null);
    } else if (d < s) {
      setS(d);
    } else {
      setE(d);
    }
  }

  function move(delta: number) {
    setView((v) => {
      const m = v.m + delta;
      return { y: v.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 };
    });
  }

  // Monday-first grid for the month in view.
  const first = ymd(view.y, view.m, 1);
  const lead = (dateParts(first).wd + 6) % 7;
  const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) =>
      ymd(view.y, view.m, i + 1),
    ),
  ];
  while (cells.length % 7) cells.push(null);

  const lo = s;
  const hi = e ?? s;
  const n = e ? daysInclusive(s, e) : 1;

  return (
    <Sheet open onClose={onClose} title="When are you going?">
      <p className="-mt-2 mb-3 font-hand text-xl text-accent">
        {e === null ? "now tap your last day" : "tap any day to start again"}
      </p>

      <div className="rounded-2xl border border-ink/10 bg-card p-3 shadow-[0_1px_0_rgba(23,43,70,0.06)]">
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Previous month"
            className="rounded-full p-2 hover:bg-ink/5"
          >
            <ChevronLeft size={20} />
          </button>
          <p className="font-serif text-xl">
            {MONTH_LONG[view.m]} <span className="text-muted">{view.y}</span>
          </p>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Next month"
            className="rounded-full p-2 hover:bg-ink/5"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        <div className="grid grid-cols-7 text-center font-hand text-lg leading-none text-muted">
          {WEEK.map((w) => (
            <span key={w} className="pb-2">
              {w}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1">
          {cells.map((d, i) => {
            if (!d) return <span key={`x${i}`} />;
            const inRange = d >= lo && d <= hi;
            const isLo = d === lo;
            const isHi = d === hi;
            const col = i % 7;
            const wash = inRange && !(isLo && isHi);
            const leftCap = isLo || col === 0 || dateParts(d).d === 1;
            const rightCap =
              isHi || col === 6 || d === ymd(view.y, view.m, daysInMonth);
            const end = isLo || isHi;
            return (
              <button
                key={d}
                type="button"
                onClick={() => tap(d)}
                aria-label={niceDate(d, true)}
                aria-pressed={inRange}
                className="relative grid h-11 place-items-center"
              >
                {wash && (
                  <span
                    className={`absolute inset-y-1 bg-ink/[0.07] ${leftCap ? "left-1 rounded-l-full" : "left-0"} ${rightCap ? "right-1 rounded-r-full" : "right-0"}`}
                  />
                )}
                {end && (
                  <svg
                    viewBox="0 0 40 40"
                    className={`absolute h-10 w-10 ${isLo ? "-rotate-6" : "rotate-3"}`}
                    aria-hidden
                  >
                    <path
                      d="M20 2.5c9.8-.3 17.6 7.4 17.4 17.6-.2 9.6-8.4 17.6-18 17.4C9.7 37.3 2.4 29.6 2.6 20 2.8 10.2 10.6 2.8 20 2.5Z"
                      className="fill-ink"
                    />
                  </svg>
                )}
                <span
                  className={`relative font-serif text-[17px] tabular-nums ${end ? "text-paper" : d === today ? "text-accent underline decoration-accent/60 underline-offset-4" : "text-ink"}`}
                >
                  {dateParts(d).d}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-serif text-lg leading-tight">
            {niceDate(s)}
            {e && e !== s && (
              <>
                <span className="mx-1.5 font-hand text-xl text-muted">to</span>
                {niceDate(e)}
              </>
            )}
          </p>
          <p className="font-type text-[11px] uppercase tracking-wider text-muted">
            {e ? `${n} ${n === 1 ? "day" : "days"}` : "pick a last day"}
          </p>
        </div>
        <button
          type="button"
          className={btnPrimary}
          disabled={!e}
          onClick={() => e && onDone(s, e)}
        >
          Done
        </button>
      </div>
      <button
        type="button"
        className="mt-3 text-sm text-muted underline underline-offset-4"
        onClick={() => {
          setS(today);
          setE(addDays(today, 6));
          const p = dateParts(today);
          setView({ y: p.y, m: p.mo });
        }}
      >
        Start from this week
      </button>
    </Sheet>
  );
}
