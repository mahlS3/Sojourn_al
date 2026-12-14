"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, CalendarDays, Images, Inbox, Map as MapIcon, NotebookPen, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { db } from "../db";
import { prettyDate, todayIn } from "../time";
import CaptureSheet from "./CaptureSheet";
import DayView from "./DayView";
import InboxView from "./InboxView";
import ItemDetail from "./ItemDetail";
import MapView from "./MapView";
import PinnedNoteView from "./PinnedNoteView";
import TripSettings from "./TripSettings";
import UndatedView from "./UndatedView";
import { go, useDays, useTrip } from "./hooks";

export default function TripShell({ route }: { route: string[] }) {
  const [, tripId, section, arg] = route;
  const trip = useTrip(tripId);
  const days = useDays(tripId);
  const [captureOpen, setCaptureOpen] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);

  const counts = useLiveQuery(async () => {
    if (!tripId) return { inbox: 0, undated: 0 };
    const [items, media] = await Promise.all([
      db().items.where("tripId").equals(tripId).toArray(),
      db().media.where("tripId").equals(tripId).toArray(),
    ]);
    return {
      inbox: items.filter((i) => !i.deleted && !i.dayId).length,
      undated: media.filter((m) => !m.deleted && !m.dayId && !m.deviceOnly).length,
    };
  }, [tripId]);

  // Pick a day when the trip opens: today if the trip is on, else day one.
  useEffect(() => {
    if (!trip || section || !days.length) return;
    const today = todayIn(trip.timeZone);
    const d = days.find((x) => x.date === today) ?? days[0];
    go(`t/${trip.id}/d/${d.date}`, true);
  }, [trip, days, section]);

  const currentDate = section === "d" ? arg : null;
  useEffect(() => {
    if (!currentDate || !stripRef.current) return;
    const el = stripRef.current.querySelector<HTMLElement>(`[data-date="${currentDate}"]`);
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [currentDate]);

  if (trip === undefined) return null;
  if (trip === null)
    return (
      <main className="mx-auto max-w-md p-8 text-center">
        <p className="font-serif text-2xl">This trip isn&apos;t on this device.</p>
        <button className="mt-4 underline" onClick={() => go("")}>
          Back to trips
        </button>
      </main>
    );

  const day = currentDate ? days.find((d) => d.date === currentDate) : undefined;
  const dayIndex = day ? days.indexOf(day) : -1;

  const tabs = [
    { key: "d", label: "Days", icon: CalendarDays, path: `t/${trip.id}/d/${currentDate ?? days[0]?.date ?? ""}` },
    { key: "inbox", label: "Inbox", icon: Inbox, path: `t/${trip.id}/inbox`, n: counts?.inbox },
    { key: "undated", label: "Undated", icon: Images, path: `t/${trip.id}/undated`, n: counts?.undated },
    { key: "map", label: "Map", icon: MapIcon, path: `t/${trip.id}/map` },
    { key: "note", label: "Note", icon: NotebookPen, path: `t/${trip.id}/note` },
  ];

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/95 backdrop-blur">
        <div className="flex items-center gap-2 px-3 pt-3">
          <button className="rounded-full p-2 hover:bg-ink/5" aria-label="All trips" onClick={() => go("")}>
            <ArrowLeft size={20} />
          </button>
          <button className="min-w-0 flex-1 text-left" onClick={() => go(`t/${trip.id}/settings`)}>
            <p className="truncate font-serif text-xl leading-tight">{trip.title}</p>
            <p className="text-xs text-muted">
              {prettyDate(trip.startDate, false)} – {prettyDate(trip.endDate, false)} · {trip.timeZone}
            </p>
          </button>
        </div>
        {section === "d" && (
          <div ref={stripRef} className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 py-2">
            {days.map((d, i) => (
              <button
                key={d.id}
                data-date={d.date}
                onClick={() => go(`t/${trip.id}/d/${d.date}`, true)}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-center transition ${
                  d.date === currentDate ? "border-ink bg-ink text-paper" : "border-ink/10 bg-white/60 hover:bg-white"
                }`}
              >
                <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-70">Day {String(i + 1).padStart(2, "0")}</span>
                <span className="block text-sm">{prettyDate(d.date, false)}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1 px-4 pb-36 pt-4">
        {section === "d" && day && (
          <DayView
            trip={trip}
            day={day}
            dayNumber={dayIndex + 1}
            onPrev={dayIndex > 0 ? () => go(`t/${trip.id}/d/${days[dayIndex - 1].date}`, true) : undefined}
            onNext={dayIndex < days.length - 1 ? () => go(`t/${trip.id}/d/${days[dayIndex + 1].date}`, true) : undefined}
          />
        )}
        {section === "inbox" && <InboxView trip={trip} days={days} />}
        {section === "undated" && <UndatedView trip={trip} days={days} />}
        {section === "map" && <MapView trip={trip} />}
        {section === "note" && <PinnedNoteView trip={trip} />}
        {section === "i" && arg && <ItemDetail trip={trip} itemId={arg} days={days} />}
        {section === "settings" && <TripSettings trip={trip} />}
      </main>

      <button
        onClick={() => setCaptureOpen(true)}
        aria-label="Add photos, a link or a note"
        className="fixed bottom-24 left-1/2 z-40 grid h-16 w-16 -translate-x-1/2 place-items-center rounded-full bg-ink text-paper shadow-xl transition active:scale-95"
      >
        <Plus size={30} />
      </button>

      <nav className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-ink/10 bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="grid grid-cols-5">
          {tabs.map((t) => {
            const active = section === t.key || (t.key === "d" && section === "i");
            const Icon = t.icon;
            return (
              <li key={t.key}>
                <button
                  onClick={() => go(t.path)}
                  className={`relative flex w-full flex-col items-center gap-0.5 py-2.5 text-[11px] ${active ? "text-ink" : "text-muted"}`}
                >
                  <Icon size={20} strokeWidth={active ? 2.4 : 1.8} />
                  {t.label}
                  {!!t.n && (
                    <span className="absolute right-3 top-1.5 min-w-4 rounded-full bg-accent px-1 text-[10px] font-semibold text-white">
                      {t.n}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <CaptureSheet
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        trip={trip}
        day={section === "d" ? day ?? null : null}
      />
    </div>
  );
}
