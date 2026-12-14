"use client";

import { CaretLeftIcon, CaretRightIcon, PlusIcon, ShareNetworkIcon, WarningIcon, XIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { hhmm, minutesOf, money, nowIso, shortDate, uid } from "@/lib/journal/time";
import { STATUSES, type Item, type Media, type TripDoc } from "@/lib/journal/types";
import { cn } from "@/lib/utils";
import { STATUS_STYLE, TYPE_ICON } from "./icons";
import { Empty, Stars, StoredImage, chip, field } from "./ui";

type Entry = { kind: "item"; at: number; item: Item } | { kind: "photo"; at: number; media: Media };

export default function DayView({
  doc,
  dayIndex,
  setDayIndex,
  update,
  openItem,
  openPhoto,
  onShare,
}: {
  doc: TripDoc;
  dayIndex: number;
  setDayIndex: (i: number) => void;
  update: (fn: (d: TripDoc) => void) => void;
  openItem: (id: string) => void;
  openPhoto: (id: string) => void;
  onShare: (dayId: string) => void;
}) {
  const day = doc.days[dayIndex];
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [quick, setQuick] = useState("");
  const [quickTime, setQuickTime] = useState("");
  const [extra, setExtra] = useState({ label: "", amount: "" });
  if (!day) return <Empty>This trip has no days.</Empty>;

  const cur = doc.trip.currency;
  const items = doc.items.filter((i) => i.dayId === day.id);
  const photos = doc.media.filter((m) => m.date === day.date);
  const loosePhotos = photos.filter((m) => !m.itemId || !items.some((i) => i.id === m.itemId));
  const alerts = items.filter((i) => i.status === "needs_confirming" || (i.hardTime && !i.hardTimeChecked));
  const entries: Entry[] = [
    ...items.map((item) => ({ kind: "item" as const, at: minutesOf(item.start), item })),
    ...loosePhotos.map((media) => ({ kind: "photo" as const, at: minutesOf(media.time), media })),
  ].sort((a, b) => a.at - b.at || (a.kind === "item" ? -1 : 1));
  const extras = doc.extras.filter((e) => e.dayId === day.id);
  const spent = items.reduce((s, i) => s + (i.actualCost ?? 0), 0) + extras.reduce((s, e) => s + e.amount, 0);
  const planned = items.reduce((s, i) => s + (i.status !== "skipped" ? i.plannedCost ?? 0 : 0), 0);

  const setDay = (fn: (d: TripDoc["days"][number]) => void) => update((d) => { const x = d.days.find((y) => y.id === day.id); if (x) fn(x); });

  function addQuick() {
    if (!quick.trim()) return;
    const now = nowIso();
    update((d) =>
      void d.items.push({ id: uid(), dayId: day.id, type: "activity", title: quick.trim(), start: quickTime || undefined, hardTime: false, hardTimeChecked: false, status: "planned", note: "", attachments: [], createdAt: now, updatedAt: now }),
    );
    setQuick("");
    setQuickTime("");
  }

  return (
    <div
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const t = touch.current;
        touch.current = null;
        if (!t) return;
        const dx = e.changedTouches[0].clientX - t.x;
        const dy = e.changedTouches[0].clientY - t.y;
        const target = e.target as HTMLElement;
        if (target.closest("input,textarea,select,[data-noswipe]")) return;
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) setDayIndex(Math.min(doc.days.length - 1, Math.max(0, dayIndex + (dx < 0 ? 1 : -1))));
      }}
    >
      {/* Day strip */}
      <div className="-mx-4 flex items-center gap-1 px-4" data-noswipe>
        <button aria-label="Previous day" disabled={dayIndex === 0} onClick={() => setDayIndex(dayIndex - 1)} className="rounded-full p-1.5 hover:bg-ink/5 disabled:opacity-30"><CaretLeftIcon /></button>
        <div className="flex flex-1 gap-1.5 overflow-x-auto py-1 [scrollbar-width:none]">
          {doc.days.map((d, i) => {
            const flagged = doc.items.some((it) => it.dayId === d.id && (it.status === "needs_confirming" || (it.hardTime && !it.hardTimeChecked)));
            return (
              <button
                key={d.id}
                onClick={() => setDayIndex(i)}
                ref={(el) => { if (el && i === dayIndex) el.scrollIntoView({ block: "nearest", inline: "center" }); }}
                className={cn("relative shrink-0 rounded-xl border px-2.5 py-1 text-center leading-tight", i === dayIndex ? "border-navy bg-navy text-cream" : "border-ink/10 bg-white hover:border-accent/40")}
              >
                <span className="block text-[10px] uppercase tracking-wide opacity-70">{shortDate(d.date).split(" ")[0]}</span>
                <span className="block text-sm font-semibold">{String(i + 1).padStart(2, "0")}</span>
                {flagged && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-accent ring-2 ring-paper" />}
              </button>
            );
          })}
        </div>
        <button aria-label="Next day" disabled={dayIndex === doc.days.length - 1} onClick={() => setDayIndex(dayIndex + 1)} className="rounded-full p-1.5 hover:bg-ink/5 disabled:opacity-30"><CaretRightIcon /></button>
      </div>

      {/* Day header */}
      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Day {String(dayIndex + 1).padStart(2, "0")} · {shortDate(day.date)}</p>
        <input aria-label="Day title" value={day.title} placeholder="Name this day" onChange={(e) => setDay((x) => void (x.title = e.target.value))} className="mt-1 w-full bg-transparent font-serif text-3xl italic outline-none placeholder:text-ink/30" />
        <input aria-label="The day in three words" value={day.threeWords} placeholder="The day in three words" onChange={(e) => setDay((x) => void (x.threeWords = e.target.value))} className="w-full bg-transparent font-hand text-2xl text-muted outline-none placeholder:text-ink/25" />
      </div>

      {/* Top of the day: what needs attention */}
      {alerts.length > 0 && (
        <div className="mt-4 space-y-2">
          {alerts.map((i) => (
            <button key={i.id} onClick={() => openItem(i.id)} className="flex w-full items-center gap-3 rounded-xl border border-accent/30 bg-accent/8 px-3 py-2.5 text-left text-sm hover:bg-accent/12">
              <WarningIcon weight="fill" className="size-5 shrink-0 text-accent" />
              <span className="min-w-0 flex-1">
                <span className="font-medium">{i.hardTime && !i.hardTimeChecked ? `${i.title}${i.start ? ` ${i.start}` : ""}, unchecked` : i.title}</span>
                <span className="block text-xs text-muted">{i.status === "needs_confirming" ? "Needs confirming" : "Hard time not checked yet"}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Timeline */}
      <ol className="relative mt-5 space-y-3 border-l-2 border-dashed border-ink/15 pl-5">
        {entries.length === 0 && <li><Empty>Nothing on this day yet. Add a plan below, or tap + to add photos.</Empty></li>}
        {entries.map((e) =>
          e.kind === "item" ? (
            <ItemRow key={e.item.id} doc={doc} item={e.item} hideAmounts={!!day.hideAmounts} onOpen={() => openItem(e.item.id)} openPhoto={openPhoto} />
          ) : (
            <li key={e.media.id} className="relative">
              <span className="absolute -left-[27px] top-3 size-3 rounded-full border-2 border-paper bg-mustard" />
              <button onClick={() => openPhoto(e.media.id)} className="flex items-center gap-3 text-left">
                <StoredImage mediaId={e.media.id} className="size-20 rotate-[-2deg] rounded-md border-4 border-white shadow-md" />
                <span className="text-sm">
                  <span className="block text-xs text-muted">{e.media.time ? hhmm(e.media.time) : "time unknown"}{e.media.check ? " · check date" : ""}</span>
                  <span className="font-hand text-xl">{e.media.caption || "Photo"}</span>
                </span>
              </button>
            </li>
          ),
        )}
      </ol>

      {/* Quick add */}
      <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); addQuick(); }}>
        <input value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="Add a plan to this day…" className={field} aria-label="Add a plan to this day" />
        <input type="time" value={quickTime} onChange={(e) => setQuickTime(e.target.value)} className={cn(field, "w-28")} aria-label="Time" />
        <button type="submit" aria-label="Add" className="grid size-10 shrink-0 place-items-center rounded-full bg-navy text-cream"><PlusIcon weight="bold" /></button>
      </form>

      {/* Money */}
      <div className="mt-6 rounded-2xl border border-ink/10 bg-white p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-lg italic">Today&apos;s money</h3>
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" checked={!day.hideAmounts} onChange={(e) => setDay((x) => void (x.hideAmounts = !e.target.checked))} className="accent-[var(--accent)]" /> show amounts
          </label>
        </div>
        {day.hideAmounts ? (
          <p className="mt-2 text-sm text-muted">Amounts are hidden on this day. Just the story.</p>
        ) : (
          <>
            <p className="mt-1 text-sm"><span className="text-2xl font-semibold">{money(spent, cur) || money(0, cur)}</span> <span className="text-muted">spent{planned ? ` · ${money(planned, cur)} planned` : ""}</span></p>
            {extras.length > 0 && (
              <ul className="mt-2 space-y-1 text-sm">
                {extras.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-2">
                    <span>{x.label} <span className="text-xs text-muted">extra</span></span>
                    <span className="flex items-center gap-2">{money(x.amount, cur)}<button aria-label={`Remove ${x.label}`} onClick={() => update((d) => void (d.extras = d.extras.filter((y) => y.id !== x.id)))} className="text-muted hover:text-accent"><XIcon className="size-3.5" /></button></span>
                  </li>
                ))}
              </ul>
            )}
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const amount = Number(extra.amount);
                if (!extra.label.trim() || !amount) return;
                update((d) => void d.extras.push({ id: uid(), dayId: day.id, label: extra.label.trim(), amount }));
                setExtra({ label: "", amount: "" });
              }}
            >
              <input value={extra.label} onChange={(e) => setExtra({ ...extra, label: e.target.value })} placeholder="Unplanned extra" className={field} aria-label="Extra" />
              <input value={extra.amount} onChange={(e) => setExtra({ ...extra, amount: e.target.value })} type="number" inputMode="decimal" placeholder={cur} className={cn(field, "w-24")} aria-label="Amount" />
              <button type="submit" className="shrink-0 rounded-full border border-ink/15 px-3 text-sm hover:border-accent/50 hover:text-accent">Add</button>
            </form>
          </>
        )}
      </div>

      <div className="mt-4">
        <textarea aria-label="Day note" rows={3} value={day.note} onChange={(e) => setDay((x) => void (x.note = e.target.value))} placeholder="Anything else about today…" className={cn(field, "font-hand text-xl")} />
      </div>

      <button onClick={() => onShare(day.id)} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-navy py-3 font-medium text-cream shadow-lg shadow-navy/20">
        <ShareNetworkIcon weight="bold" /> Share this day as a Story
      </button>
    </div>
  );
}

function ItemRow({ doc, item, hideAmounts, onOpen, openPhoto }: { doc: TripDoc; item: Item; hideAmounts: boolean; onOpen: () => void; openPhoto: (id: string) => void }) {
  const Icon = TYPE_ICON[item.type];
  const place = doc.places.find((p) => p.id === item.placeId);
  const photos = doc.media.filter((m) => m.itemId === item.id);
  const unchecked = item.hardTime && !item.hardTimeChecked;
  const cost = item.actualCost ?? item.plannedCost;
  return (
    <li className="relative">
      <span className={cn("absolute -left-[29px] top-3 grid size-4 place-items-center rounded-full border-2 border-paper", unchecked || item.status === "needs_confirming" ? "bg-accent" : "bg-navy")} />
      <div className={cn("rounded-xl border bg-white px-3 py-2.5 shadow-sm", unchecked ? "border-accent/50" : "border-ink/10", item.status === "skipped" && "opacity-60")}>
        <button onClick={onOpen} className="flex w-full items-start gap-3 text-left">
          <Icon className="mt-0.5 size-5 shrink-0 text-accent" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-baseline gap-x-2">
              {item.start && <span className="text-xs font-semibold tabular-nums text-muted">{item.start}{item.end ? `–${item.end}` : ""}</span>}
              <span className={cn("font-medium", item.status === "skipped" && "line-through")}>{item.title}</span>
            </span>
            {place && place.name !== item.title && <span className="block truncate text-xs text-muted">{place.name}</span>}
            {item.note && <span className="mt-0.5 line-clamp-2 block text-xs text-ink/70">{item.note}</span>}
            <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {item.status !== "done" && <span className={cn(chip, STATUS_STYLE[item.status])}>{STATUSES.find((s) => s.value === item.status)?.label}</span>}
              {unchecked && <span className={cn(chip, "border border-accent text-accent")}>hard time, unchecked</span>}
              {item.review && item.review.rating > 0 && <Stars value={item.review.rating} />}
              {item.attachments.length > 0 && <span className={cn(chip, "bg-ink/5 text-muted")}>{item.attachments.length} file{item.attachments.length > 1 ? "s" : ""}</span>}
              {!hideAmounts && cost != null && <span className="text-xs text-muted">{money(cost, doc.trip.currency)}{item.actualCost == null ? " planned" : ""}</span>}
            </span>
          </span>
        </button>
        {photos.length > 0 && (
          <div className="mt-2 flex gap-1.5 overflow-x-auto" data-noswipe>
            {photos.map((m) => (
              <button key={m.id} onClick={() => openPhoto(m.id)} className="shrink-0 overflow-hidden rounded-md">
                <StoredImage mediaId={m.id} className="size-16" alt={m.caption || `Photo at ${hhmm(m.time) || "an unknown time"}`} />
              </button>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}
