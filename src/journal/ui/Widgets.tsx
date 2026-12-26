"use client";

import { useLiveQuery } from "dexie-react-hooks";
import {
  CheckIcon,
  ClockIcon,
  CloudSunIcon,
  HourglassMediumIcon,
  ImageIcon,
  PathIcon,
  WalletIcon,
  XIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { useEffect, useState, type ReactNode } from "react";
import { db } from "../db";
import { budgetSummary, formatMoney } from "../money";
import { fetchWeather, type Weather } from "../services";
import { prettyDate, todayIn } from "../time";
import { guessTimeZone } from "../trip";
import type { Trip } from "../types";
import {
  WIDGET_INFO,
  WIDGET_KINDS,
  addWidget,
  clockIn,
  countdown,
  nextStop,
  photoOfTheDay,
  readWidgets,
  removeWidget,
  zoneDiffLabel,
  type HomeWidget,
  type WidgetKind,
} from "../widgets";
import { Thumb } from "./bits";
import { go } from "./hooks";
import { BottomSheet } from "./kit";
import { placeName } from "./PlacesCarousel";

const ICONS: Record<WidgetKind, PhosphorIcon> = {
  countdown: HourglassMediumIcon,
  weather: CloudSunIcon,
  localtime: ClockIcon,
  budget: WalletIcon,
  nextup: PathIcon,
  photo: ImageIcon,
};

function useWidgets() {
  return useLiveQuery(readWidgets, []);
}

/** Ticks once a minute, so clocks and "today" stay current while Home is open. */
function useMinute() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** The olive countdown card with its big mono number (mockup frame 10). */
function CountdownCard({ trip, now }: { trip: Trip; now: number }) {
  const c = countdown(trip, todayIn(trip.timeZone || "UTC", now), placeName(trip));
  return (
    <span className="flex items-baseline gap-2.5 rounded-[20px] bg-[var(--sj-drawer)] px-4 py-3.5 text-white">
      <b className="font-mono text-[38px] font-bold leading-none tabular-nums">{c.big}</b>
      <small className="text-[13px]">{c.line}</small>
    </span>
  );
}

/**
 * "Add a widget · Shows on your Home tab" (mockup frame 10). Tap a row to put it on Home; tap an
 * added one again to take it off.
 */
export function AddWidgetSheet({ trip, open, onOpenChange }: { trip: Trip; open: boolean; onOpenChange: (o: boolean) => void }) {
  const widgets = useWidgets() ?? [];
  const now = useMinute();
  const place = placeName(trip);
  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Add a widget" description="Shows on your Home tab" linen>
      <p className="-mt-3 mb-3 text-[13px] text-[var(--sj-trips-fg-soft)]">Shows on your Home tab</p>
      <CountdownCard trip={trip} now={now} />
      <ul className="mt-2.5">
        {WIDGET_KINDS.map((k) => {
          const on = widgets.find((w) => w.tripId === trip.id && w.kind === k);
          const I = ICONS[k];
          return (
            <li key={k} className="border-b border-[#EAE5DB] last:border-0">
              <button
                type="button"
                aria-pressed={!!on}
                onClick={() => (on ? removeWidget(on.id) : addWidget(trip.id, k))}
                className="flex min-h-14 w-full items-center gap-3 px-1.5 py-2 text-left"
              >
                <I size={22} weight="light" className="shrink-0 text-[var(--sj-olive)]" aria-hidden />
                <span className="min-w-0 flex-1">
                  <b className="block text-[14px] font-semibold">{WIDGET_INFO[k].title}</b>
                  <small className="block text-[12px] text-[var(--sj-trips-fg-soft)]">{WIDGET_INFO[k].line(place)}</small>
                </span>
                {on ? (
                  <span className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--sj-olive)] px-2.5 py-1 text-[11px] font-semibold text-white">
                    <CheckIcon size={12} weight="bold" aria-hidden /> On Home
                  </span>
                ) : k === "countdown" ? (
                  <span className="shrink-0 rounded-full bg-[#EEF0E6] px-2 py-0.5 text-[11px] font-semibold text-[var(--sj-olive)]">Suggested</span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </BottomSheet>
  );
}

/** The widgets on the Home tab, as small cards, each with a way to take it off. */
export function HomeWidgets() {
  const widgets = useWidgets();
  const trips = useLiveQuery(async () => new Map((await db().trips.toArray()).filter((t) => !t.deleted).map((t) => [t.id, t])), []);
  const now = useMinute();
  if (!widgets || !trips) return null;
  const shown = widgets.filter((w) => trips.has(w.tripId));
  if (!shown.length) return null;
  return (
    <section aria-label="Your widgets" className="grid grid-cols-2 gap-3">
      {shown.map((w) => (
        <WidgetCard key={w.id} w={w} trip={trips.get(w.tripId)!} now={now} />
      ))}
    </section>
  );
}

function WidgetCard({ w, trip, now }: { w: HomeWidget; trip: Trip; now: number }) {
  const title = WIDGET_INFO[w.kind].title;
  const wide = w.kind === "countdown" || w.kind === "photo" || w.kind === "nextup";
  const remove = (
    <button
      type="button"
      onClick={() => removeWidget(w.id)}
      aria-label={`Remove the ${title.toLowerCase()} widget for ${placeName(trip)}`}
      className={`absolute right-0 top-0 grid h-11 w-11 place-items-center rounded-full ${w.kind === "countdown" || w.kind === "photo" ? "text-white/85" : "text-[var(--sj-trips-fg-soft)]"}`}
    >
      <XIcon size={15} weight="bold" aria-hidden />
    </button>
  );
  if (w.kind === "countdown")
    return (
      <div className="relative col-span-2">
        <button type="button" onClick={() => go(`t/${trip.id}`)} className="block w-full text-left" aria-label={`${title} for ${placeName(trip)}. Open the trip.`}>
          <CountdownCard trip={trip} now={now} />
        </button>
        {remove}
      </div>
    );
  if (w.kind === "photo") return <PhotoCard trip={trip} now={now} remove={remove} />;
  return (
    <div className={`relative ${wide ? "col-span-2" : ""} rounded-[20px] border border-[var(--sj-outline)] bg-white p-3.5 pr-10 shadow-[0_6px_18px_-12px_rgba(23,43,70,0.35)]`}>
      <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--sj-trips-fg-soft)]">
        {(() => {
          const I = ICONS[w.kind];
          return <I size={15} weight="light" className="text-[var(--sj-olive)]" aria-hidden />;
        })()}
        <span className="truncate">
          {title} · {placeName(trip)}
        </span>
      </p>
      <div className="mt-1.5">
        {w.kind === "weather" ? (
          <WeatherBody trip={trip} now={now} />
        ) : w.kind === "localtime" ? (
          <Big main={clockIn(trip.timeZone || "UTC", now)} line={zoneDiffLabel(trip.timeZone || "UTC", guessTimeZone(), now)} />
        ) : w.kind === "budget" ? (
          <BudgetBody trip={trip} />
        ) : (
          <NextUpBody trip={trip} now={now} />
        )}
      </div>
      {remove}
    </div>
  );
}

function Big({ main, line }: { main: ReactNode; line?: ReactNode }) {
  return (
    <>
      <b className="block font-mono text-[24px] font-bold leading-tight tabular-nums text-[var(--sj-trips-fg)]">{main}</b>
      {line && <span className="block text-[12px] text-[var(--sj-trips-fg-soft)]">{line}</span>}
    </>
  );
}

function WeatherBody({ trip, now }: { trip: Trip; now: number }) {
  const d = trip.destination;
  const today = todayIn(trip.timeZone || "UTC", now);
  const [wx, setWx] = useState<{ key: string; w: Weather | null } | null>(null);
  const key = d ? `${d.lat},${d.lng},${today}` : "";
  useEffect(() => {
    if (!d) return;
    let live = true;
    fetchWeather({ lat: d.lat, lng: d.lng, start: today, end: today }).then((w) => live && setWx({ key: `${d.lat},${d.lng},${today}`, w }));
    return () => {
      live = false;
    };
  }, [d, today]);
  if (!d) return <span className="block text-[12.5px] text-[var(--sj-trips-fg-soft)]">Add the place in Edit to see the weather.</span>;
  if (!wx || wx.key !== key) return <span className="block text-[12.5px] text-[var(--sj-trips-fg-soft)]">Checking…</span>;
  const w = wx.w;
  if (!w || w.maxC == null) return <span className="block text-[12.5px] text-[var(--sj-trips-fg-soft)]">No weather right now. Try again later.</span>;
  return (
    <Big
      main={`${Math.round(w.maxC)}°`}
      line={`Low ${Math.round(w.minC ?? w.maxC)}°${w.rainyDays ? " · rain" : ""}${w.kind === "forecast" ? "" : " · last year"}`}
    />
  );
}

function BudgetBody({ trip }: { trip: Trip }) {
  const s = useLiveQuery(async () => {
    const [costs, items] = await Promise.all([db().costs.where("tripId").equals(trip.id).toArray(), db().items.where("tripId").equals(trip.id).toArray()]);
    return budgetSummary(trip, costs, new Map(items.filter((i) => !i.deleted).map((i) => [i.id, i.type])));
  }, [trip]);
  if (!s) return null;
  if (s.left == null)
    return (
      <button type="button" onClick={() => go(`t/${trip.id}/budget`)} className="block min-h-11 text-left text-[12.5px] font-medium text-[var(--sj-olive)]">
        Set a budget
      </button>
    );
  return (
    <button type="button" onClick={() => go(`t/${trip.id}/budget`)} className="block w-full text-left">
      <Big main={formatMoney(s.left, s.currency)} line={`left of ${formatMoney(s.budget ?? 0, s.currency)}`} />
    </button>
  );
}

function NextUpBody({ trip, now }: { trip: Trip; now: number }) {
  const tz = trip.timeZone || "UTC";
  const today = todayIn(tz, now);
  const hhmm = clockIn(tz, now);
  const next = useLiveQuery(async () => {
    const [days, items] = await Promise.all([db().days.where("tripId").equals(trip.id).toArray(), db().items.where("tripId").equals(trip.id).toArray()]);
    return nextStop(days.filter((d) => !d.deleted), items, today, hhmm) ?? null;
  }, [trip.id, today, hhmm]);
  if (next === undefined) return null;
  if (!next) return <span className="block text-[12.5px] text-[var(--sj-trips-fg-soft)]">Nothing planned yet.</span>;
  return (
    <button type="button" onClick={() => go(`t/${trip.id}/d/${next.date}`)} className="block w-full text-left">
      <b className="block truncate font-serif text-[19px] font-normal leading-snug text-[var(--sj-trips-fg)]">{next.item.title}</b>
      <span className="block text-[12px] text-[var(--sj-trips-fg-soft)]">
        {next.date === today ? "Today" : prettyDate(next.date)}
        {next.item.startTime ? ` · ${next.item.startTime}` : ""}
      </span>
    </button>
  );
}

function PhotoCard({ trip, now, remove }: { trip: Trip; now: number; remove: ReactNode }) {
  const today = todayIn(trip.timeZone || "UTC", now);
  const photo = useLiveQuery(async () => {
    const all = (await db().media.where("tripId").equals(trip.id).toArray()).filter((m) => !m.deleted && !m.deviceOnly && m.kind === "photo");
    return photoOfTheDay(all, today) ?? null;
  }, [trip.id, today]);
  return (
    <div className="relative col-span-2 overflow-hidden rounded-[20px] bg-[var(--sj-drawer)] shadow-[0_6px_18px_-12px_rgba(23,43,70,0.45)]">
      <button type="button" onClick={() => go(`t/${trip.id}/journal`)} className="block w-full text-left" aria-label={`Photo of the day from ${placeName(trip)}. Open the journal.`}>
        {photo ? (
          <Thumb mediaId={photo.id} size="preview" className="aspect-[16/10] w-full" />
        ) : (
          <span className="grid aspect-[16/10] w-full place-items-center px-6 text-center text-[13px] text-white/85">Add photos to the trip and one shows here each day.</span>
        )}
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-3.5 pb-3 pt-8 text-white">
          <span className="block text-[11.5px] opacity-90">Photo of the day</span>
          <span className="block font-serif text-lg leading-tight">{placeName(trip)}</span>
        </span>
      </button>
      {remove}
    </div>
  );
}
