"use client";

import { ArrowSquareOutIcon, CalendarBlankIcon, CheckIcon, PlusIcon, TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { mapsLink } from "@/lib/journal/links";
import { addDays, longDate, money, nowIso, shortDate, uid } from "@/lib/journal/time";
import { STATUSES, VERDICTS, type ChecklistKind, type Item, type ItemStatus, type TripDoc, type Verdict } from "@/lib/journal/types";
import { cn } from "@/lib/utils";
import AttachmentList from "./AttachmentList";
import { STATUS_STYLE, TYPE_ICON } from "./icons";
import { Empty, Stars, StoredImage, chip, field, label } from "./ui";

type Update = (fn: (d: TripDoc) => void) => void;

function dayLabel(doc: TripDoc, dayId: string | null) {
  const i = doc.days.findIndex((d) => d.id === dayId);
  return i < 0 ? "Inbox" : `Day ${String(i + 1).padStart(2, "0")} · ${shortDate(doc.days[i].date)}`;
}

function ItemLine({ doc, item, onOpen, right }: { doc: TripDoc; item: Item; onOpen: () => void; right?: ReactNode }) {
  const Icon = TYPE_ICON[item.type];
  const place = doc.places.find((p) => p.id === item.placeId);
  return (
    <li className="flex items-center gap-3 rounded-xl border border-ink/10 bg-white px-3 py-2.5">
      <Icon className="size-5 shrink-0 text-accent" />
      <button onClick={onOpen} className="min-w-0 flex-1 text-left">
        <span className="block truncate font-medium">{item.title}</span>
        <span className="block truncate text-xs text-muted">{[place?.name, item.link && !place ? item.link.siteName ?? "link" : null, item.note].filter(Boolean).join(" · ") || "No details yet"}</span>
      </button>
      {right}
    </li>
  );
}

/* ---------- Inbox: items without a day ---------- */
export function InboxView({ doc, update, openItem }: { doc: TripDoc; update: Update; openItem: (id: string) => void }) {
  const inbox = doc.items.filter((i) => !i.dayId);
  return (
    <div>
      <p className="mb-3 text-sm text-muted">Ideas and saved links that don&apos;t have a day yet. Give one a day when you know it.</p>
      {inbox.length === 0 ? (
        <Empty>The inbox is empty. Paste a link with + and leave the day blank to keep it here.</Empty>
      ) : (
        <ul className="space-y-2">
          {inbox.map((i) => (
            <ItemLine
              key={i.id}
              doc={doc}
              item={i}
              onOpen={() => openItem(i.id)}
              right={
                <select aria-label={`Move ${i.title} to a day`} className="max-w-32 rounded-lg border border-ink/15 bg-paper px-2 py-1 text-xs" value="" onChange={(e) => update((d) => { const x = d.items.find((y) => y.id === i.id); if (x) { x.dayId = e.target.value; if (x.status === "idea") x.status = "planned"; x.updatedAt = nowIso(); } })}>
                  <option value="">Move to…</option>
                  {doc.days.map((d, n) => <option key={d.id} value={d.id}>Day {String(n + 1).padStart(2, "0")} · {shortDate(d.date)}</option>)}
                </select>
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Undated pile ---------- */
export function UndatedView({ doc, update, openPhoto }: { doc: TripDoc; update: Update; openPhoto: (id: string) => void }) {
  const dates = new Set(doc.days.map((d) => d.date));
  const pile = doc.media.filter((m) => !m.date || !dates.has(m.date));
  const [dragging, setDragging] = useState<string | null>(null);
  const move = (mediaId: string, date: string) =>
    update((d) => {
      const m = d.media.find((x) => x.id === mediaId);
      if (m) {
        m.date = date;
        m.time = null;
        m.dateSource = "manual";
        m.check = false;
      }
    });
  return (
    <div>
      <p className="mb-3 text-sm text-muted">Photos with no date inside them (often ones sent through chat apps) wait here instead of landing on today. Drag one onto a day, or pick its day.</p>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {doc.days.map((d, i) => (
          <span
            key={d.id}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); if (id) move(id, d.date); setDragging(null); }}
            className={cn("rounded-lg border px-2.5 py-1 text-xs", dragging ? "border-accent border-dashed bg-accent/5" : "border-ink/10 bg-white")}
          >
            Day {String(i + 1).padStart(2, "0")}
          </span>
        ))}
      </div>
      {pile.length === 0 ? (
        <Empty>Every photo has a day.</Empty>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {pile.map((m) => (
            <div key={m.id} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", m.id); setDragging(m.id); }} onDragEnd={() => setDragging(null)} className="rounded-xl border border-ink/10 bg-white p-2">
              <button onClick={() => openPhoto(m.id)} className="block w-full overflow-hidden rounded-lg">
                <StoredImage mediaId={m.id} className="aspect-square w-full" alt={m.caption ?? m.name} />
              </button>
              <p className="mt-1 truncate text-xs text-muted">{m.date ? `Dated ${longDate(m.date)}, outside the trip` : m.caption || m.name}</p>
              <select aria-label="Put on a day" className="mt-1 w-full rounded-lg border border-ink/15 bg-paper px-2 py-1 text-xs" value="" onChange={(e) => e.target.value && move(m.id, e.target.value)}>
                <option value="">Put on a day…</option>
                {doc.days.map((d, i) => <option key={d.id} value={d.date}>Day {String(i + 1).padStart(2, "0")} · {shortDate(d.date)}</option>)}
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Plan: every item by status, with money ---------- */
const PLAN_ORDER: ItemStatus[] = ["needs_confirming", "idea", "planned", "booked", "done", "skipped"];

export function PlanView({ doc, openItem, update }: { doc: TripDoc; openItem: (id: string) => void; update: Update }) {
  const cur = doc.trip.currency;
  const live = doc.items.filter((i) => i.status !== "skipped");
  const planned = live.reduce((s, i) => s + (i.plannedCost ?? 0), 0);
  const actual = doc.items.reduce((s, i) => s + (i.actualCost ?? 0), 0) + doc.extras.reduce((s, e) => s + e.amount, 0);
  const unchecked = doc.items.filter((i) => i.hardTime && !i.hardTimeChecked);
  const [show, setShow] = useState<ItemStatus | "all">("all");
  const [title, setTitle] = useState("");

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat n={String(live.length)} label="plans" />
        <Stat n={money(planned, cur) || "–"} label="planned" />
        <Stat n={money(actual, cur) || "–"} label="spent" />
      </div>
      {unchecked.length > 0 && (
        <div className="rounded-xl border border-accent/30 bg-accent/5 p-3 text-sm">
          <p className="flex items-center gap-1.5 font-medium text-accent"><WarningIcon weight="fill" /> {unchecked.length} hard time{unchecked.length > 1 ? "s" : ""} not checked</p>
          <ul className="mt-1 space-y-0.5">
            {unchecked.map((i) => <li key={i.id}><button className="hover:underline" onClick={() => openItem(i.id)}>{i.title}{i.start ? ` ${i.start}` : ""} · {dayLabel(doc, i.dayId)}</button></li>)}
          </ul>
        </div>
      )}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          const now = nowIso();
          update((d) => void d.items.push({ id: uid(), dayId: null, type: "place", title: title.trim(), hardTime: false, hardTimeChecked: false, status: "idea", note: "", attachments: [], createdAt: now, updatedAt: now }));
          setTitle("");
        }}
      >
        <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="New idea for the trip…" aria-label="New idea" />
        <button type="submit" aria-label="Add idea" className="grid size-10 shrink-0 place-items-center rounded-full bg-navy text-cream"><PlusIcon weight="bold" /></button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        {(["all", ...PLAN_ORDER] as const).map((s) => {
          const n = s === "all" ? doc.items.length : doc.items.filter((i) => i.status === s).length;
          return (
            <button key={s} onClick={() => setShow(s)} className={cn("rounded-full border px-3 py-1 text-xs", show === s ? "border-navy bg-navy text-cream" : "border-ink/15 bg-white")}>
              {s === "all" ? "All" : STATUSES.find((x) => x.value === s)?.label} {n}
            </button>
          );
        })}
      </div>
      {PLAN_ORDER.filter((s) => show === "all" || show === s).map((s) => {
        const list = doc.items.filter((i) => i.status === s);
        if (!list.length) return null;
        return (
          <section key={s}>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><span className={cn(chip, STATUS_STYLE[s])}>{STATUSES.find((x) => x.value === s)?.label}</span><span className="text-muted">{list.length}</span></h3>
            <ul className="space-y-2">
              {list.map((i) => (
                <ItemLine key={i.id} doc={doc} item={i} onOpen={() => openItem(i.id)} right={<span className="shrink-0 text-right text-xs text-muted">{dayLabel(doc, i.dayId).split(" · ")[0]}{i.start ? <><br />{i.start}</> : null}</span>} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Stat({ n, label: l }: { n: string; label: string }) {
  return (
    <div className="rounded-xl border border-ink/10 bg-white px-2 py-3">
      <p className="truncate text-lg font-semibold">{n}</p>
      <p className="text-xs text-muted">{l}</p>
    </div>
  );
}

/* ---------- Places: reviews make a personal map ---------- */
export function PlacesView({ doc, openItem }: { doc: TripDoc; openItem: (id: string) => void }) {
  const [verdict, setVerdict] = useState<Verdict | "all">("all");
  const reviewed = doc.items.filter((i) => i.review && (i.review.rating > 0 || i.review.verdict || i.review.thoughts));
  const shown = reviewed.filter((i) => verdict === "all" || i.review?.verdict === verdict);
  const withCoords = doc.places.filter((p) => p.lat != null && p.lng != null);
  const [focus, setFocus] = useState<string | null>(null);
  const focused = doc.places.find((p) => p.id === focus) ?? withCoords.find((p) => shown.some((i) => i.placeId === p.id)) ?? withCoords[0];

  let mapSrc: string | null = null;
  if (focused?.lat != null && focused.lng != null) {
    const d = 0.02;
    mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${focused.lng - d},${focused.lat - d},${focused.lng + d},${focused.lat + d}&layer=mapnik&marker=${focused.lat},${focused.lng}`;
  }

  return (
    <div className="space-y-4">
      {mapSrc && (
        <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
          <iframe title={`Map of ${focused?.name}`} src={mapSrc} className="h-56 w-full" loading="lazy" />
          <div className="flex items-center justify-between px-3 py-2 text-sm">
            <span className="truncate font-medium">{focused?.name}</span>
            {focused && <a href={mapsLink(focused)} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-accent">Directions <ArrowSquareOutIcon /></a>}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {([{ value: "all", label: "All" }, ...VERDICTS] as const).map((v) => (
          <button key={v.value} onClick={() => setVerdict(v.value)} className={cn("rounded-full border px-3 py-1 text-xs", verdict === v.value ? "border-navy bg-navy text-cream" : "border-ink/15 bg-white")}>
            {v.label} {v.value === "all" ? reviewed.length : reviewed.filter((i) => i.review?.verdict === v.value).length}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <Empty>No reviews here yet. Mark a place done and write what you thought.</Empty>
      ) : (
        <ul className="space-y-2">
          {shown.map((i) => {
            const place = doc.places.find((p) => p.id === i.placeId);
            const r = i.review!;
            return (
              <li key={i.id} className="flex gap-3 rounded-xl border border-ink/10 bg-white p-2.5">
                {r.photoId || doc.media.find((m) => m.itemId === i.id) ? (
                  <StoredImage mediaId={(r.photoId ?? doc.media.find((m) => m.itemId === i.id)?.id)!} className="size-16 shrink-0 rounded-lg" />
                ) : (
                  <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-cream font-serif text-2xl italic text-accent">{i.title[0]}</span>
                )}
                <button onClick={() => openItem(i.id)} className="min-w-0 flex-1 text-left">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-medium">{i.title}</span>
                    {r.verdict && <span className={cn(chip, r.verdict === "go_back" ? "bg-emerald-600/10 text-emerald-800" : r.verdict === "avoid" ? "bg-accent/10 text-accent" : "bg-ink/5 text-muted")}>{VERDICTS.find((v) => v.value === r.verdict)?.label}</span>}
                  </span>
                  <Stars value={r.rating} />
                  {r.whatIHad && <span className="block truncate text-xs">Had: {r.whatIHad}</span>}
                  {r.thoughts && <span className="line-clamp-2 block text-xs text-muted">{r.thoughts}</span>}
                </button>
                {place?.lat != null && <button onClick={() => setFocus(place.id)} className="self-start text-xs text-accent">Map</button>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ---------- Documents and checklists ---------- */
const LISTS: { kind: ChecklistKind; title: string; hint: string; placeholder: string }[] = [
  { kind: "documents", title: "Documents", hint: "Passport, visa, insurance, tickets. Add an expiry date to get a warning.", placeholder: "e.g. Travel insurance" },
  { kind: "packing", title: "Packing", hint: "What goes in the bag.", placeholder: "e.g. Plug adapter" },
  { kind: "gifts", title: "Gifts and shopping", hint: "Who you're bringing something home for.", placeholder: "e.g. Tea for Mum" },
];

export function DocsView({ doc, update }: { doc: TripDoc; update: Update }) {
  const [drafts, setDrafts] = useState<Record<ChecklistKind, string>>({ documents: "", packing: "", gifts: "" });
  const tripEnd = doc.trip.endDate;
  const sixMonthsAfter = addDays(tripEnd, 183);
  const files = [...doc.items.filter((i) => i.attachments.length).map((i) => ({ i }))];

  return (
    <div className="space-y-6">
      {LISTS.map(({ kind, title, hint, placeholder }) => {
        const list = doc.checklists[kind];
        const done = list.filter((e) => e.done).length;
        return (
          <section key={kind} className="rounded-2xl border border-ink/10 bg-white p-4">
            <div className="flex items-baseline justify-between">
              <h3 className="font-serif text-xl italic">{title}</h3>
              <span className="text-xs text-muted">{done} of {list.length}</span>
            </div>
            <p className="text-xs text-muted">{hint}</p>
            <ul className="mt-3 space-y-2">
              {list.map((e) => {
                const expired = e.due && kind === "documents" && e.due < tripEnd;
                const passportShort = e.due && kind === "documents" && /passport/i.test(e.text) && e.due < sixMonthsAfter;
                return (
                  <li key={e.id} className="rounded-lg border border-ink/10 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <button
                        aria-label={e.done ? `Mark ${e.text} not done` : `Mark ${e.text} done`}
                        onClick={() => update((d) => { const x = d.checklists[kind].find((y) => y.id === e.id); if (x) x.done = !x.done; })}
                        className={cn("grid size-5 shrink-0 place-items-center rounded border", e.done ? "border-navy bg-navy text-cream" : "border-ink/25")}
                      >
                        {e.done && <CheckIcon weight="bold" className="size-3.5" />}
                      </button>
                      <input
                        aria-label="Checklist entry"
                        value={e.text}
                        onChange={(ev) => update((d) => { const x = d.checklists[kind].find((y) => y.id === e.id); if (x) x.text = ev.target.value; })}
                        className={cn("min-w-0 flex-1 bg-transparent text-sm outline-none", e.done && "text-muted line-through")}
                      />
                      {kind === "documents" && (
                        <label className="flex items-center gap-1 text-xs text-muted">
                          <CalendarBlankIcon />
                          <input type="date" aria-label={`Expiry or due date for ${e.text}`} value={e.due ?? ""} onChange={(ev) => update((d) => { const x = d.checklists[kind].find((y) => y.id === e.id); if (x) x.due = ev.target.value || undefined; })} className="w-[8.5rem] bg-transparent outline-none" />
                        </label>
                      )}
                      <button aria-label={`Delete ${e.text}`} onClick={() => update((d) => void (d.checklists[kind] = d.checklists[kind].filter((y) => y.id !== e.id)))} className="text-muted hover:text-accent"><TrashIcon className="size-4" /></button>
                    </div>
                    {(expired || passportShort) && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-accent"><WarningIcon weight="fill" /> {expired ? "Runs out before the trip ends." : "Less than six months left after the trip; many countries ask for six."}</p>
                    )}
                    {e.note && <p className="mt-1 text-xs text-muted">{e.note}</p>}
                    {kind === "documents" && (
                      <div className="mt-2">
                        <AttachmentList
                          items={e.attachments ?? []}
                          hint="A copy, kept only on this device."
                          onChange={(next) => update((d) => { const x = d.checklists[kind].find((y) => y.id === e.id); if (x) x.attachments = next; })}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(ev) => {
                ev.preventDefault();
                const text = drafts[kind].trim();
                if (!text) return;
                update((d) => void d.checklists[kind].push({ id: uid(), text, done: false }));
                setDrafts({ ...drafts, [kind]: "" });
              }}
            >
              <input className={field} placeholder={placeholder} value={drafts[kind]} onChange={(ev) => setDrafts({ ...drafts, [kind]: ev.target.value })} aria-label={`Add to ${title}`} />
              <button type="submit" aria-label="Add" className="grid size-10 shrink-0 place-items-center rounded-full bg-navy text-cream"><PlusIcon weight="bold" /></button>
            </form>
          </section>
        );
      })}
      {files.length > 0 && (
        <section className="rounded-2xl border border-ink/10 bg-white p-4">
          <h3 className="font-serif text-xl italic">Booking files</h3>
          <p className="text-xs text-muted">Files attached to plans.</p>
          <ul className="mt-2 space-y-1 text-sm">
            {files.map(({ i }) => <li key={i.id}>{i.title}: {i.attachments.map((a) => a.name).join(", ")}</li>)}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ---------- Pinned trip note ---------- */
export function NoteView({ doc, update }: { doc: TripDoc; update: Update }) {
  return (
    <div className="space-y-4">
      <div className="relative rounded-2xl border border-ink/10 bg-[#FFFDF6] p-5 shadow-md">
        <span aria-hidden className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[-3deg] bg-mustard/70" />
        <label className={label} htmlFor="pinned">Pinned to the trip, works offline</label>
        <textarea
          id="pinned"
          rows={16}
          value={doc.note.body}
          onChange={(e) => update((d) => void (d.note.body = e.target.value))}
          placeholder={"Food rules, phrases, emergency numbers, the hotel address…"}
          className="w-full resize-y bg-[repeating-linear-gradient(transparent,transparent_27px,rgba(20,37,61,0.08)_28px)] font-type text-[15px] leading-7 outline-none"
        />
      </div>
      <div>
        <span className={label}>Attachments (a passport copy, the hotel card)</span>
        <AttachmentList items={doc.note.attachments} onChange={(next) => update((d) => void (d.note.attachments = next))} hint="Stays on this device. It isn't backed up." />
      </div>
    </div>
  );
}
