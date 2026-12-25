"use client";

import { raised } from "./kit/surface";
import { useLiveQuery } from "dexie-react-hooks";
import { Copy, FileText, Paperclip, Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ClipboardTextIcon, FilePdfIcon } from "@phosphor-icons/react";
import { isPdf, pdfText, takeSharedPdf } from "../pdf-text";
import { guessBooking } from "../booking-text";
import { BOOKING_EMOJI, BOOKING_LABEL, bookingTitle, deleteBooking, saveBooking, sortBookings, type BookingInput } from "../bookings";
import { db } from "../db";
import { addDocs, DOC_LABEL, docTitle, expiresLabel, moveDoc, MY_DOCS, openDoc, PERSONAL_KINDS, removeDoc, sizeLabel, updateDoc } from "../docs";
import { formatMoney } from "../money";
import { BOOKING_KINDS, DOC_KINDS, type DocKind, type Item, type Trip } from "../types";
import { prettyDate } from "../time";
import { btnGhost, btnPrimary, input, label } from "./bits";
import { CurrencySelect } from "./Pickers";
import { DocCard, DocIcon, MineTag, Toggle } from "./kit";
import { go } from "./hooks";

const SHOW_MINE = "sj-show-my-docs";

const card = `${raised} p-4`;

/** What the reader found in a pasted email or a PDF's text, as a booking to check. */
function readBooking(trip: Trip, text: string): BookingInput {
  const yearHint = Number((trip.startDate || new Date().toISOString()).slice(0, 4));
  const g = guessBooking(text, yearHint);
  return {
    kind: g.kind,
    ref: g.ref,
    provider: g.provider,
    from: g.from,
    to: g.to,
    date: g.date,
    endDate: g.endDate,
    endTime: g.endTime,
    startTime: g.startTime,
    title: "",
    note: "",
    price: g.price,
    currency: g.currency ?? trip.currency,
  };
}

function emptyInput(trip: Trip): BookingInput {
  return { kind: "flight", ref: "", provider: "", from: "", to: "", date: null, endDate: null, endTime: null, startTime: null, title: "", note: "", price: null, currency: trip.currency };
}

/** The Bookings tab: everything booked for the trip, and its documents. All of it opens with no signal. */
export default function BookingsView({ trip }: { trip: Trip }) {
  const data = useLiveQuery(async () => {
    const items = (await db().items.where("tripId").equals(trip.id).toArray()).filter((i) => !i.deleted && i.booking);
    const costs = (await db().costs.where("tripId").equals(trip.id).toArray()).filter((c) => !c.deleted && c.itemId);
    const docs = (await db().docs.where("tripId").equals(trip.id).toArray()).sort((a, b) => a.createdAt - b.createdAt);
    const mine = (await db().docs.where("tripId").equals(MY_DOCS).toArray()).sort((a, b) => a.createdAt - b.createdAt);
    return { items: sortBookings(items), costs, docs, mine };
  }, [trip.id]);
  const [editing, setEditing] = useState<{ id?: string; value: BookingInput; files?: File[]; source?: string } | null>(null);
  const [pasting, setPasting] = useState(false);
  const [reading, setReading] = useState(false);
  const pdfRef = useRef<HTMLInputElement>(null);

  // A booking PDF: read its text on the phone, fill in what we can, and attach the file.
  async function readPdf(file: File) {
    setPasting(false);
    setReading(true);
    try {
      let text = "";
      try {
        text = await pdfText(file);
      } catch {
        text = "";
      }
      const value = text ? readBooking(trip, text) : emptyInput(trip);
      setEditing({ value, files: [file], source: text ? `Read from ${file.name}` : `${file.name} has no text to read, so fill it in` });
    } finally {
      setReading(false);
    }
  }

  // A PDF shared into Sojournal from another app lands here.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const f = takeSharedPdf();
      if (f) void readPdf(f);
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [showMine, setShowMine] = useState(() => typeof window !== "undefined" && localStorage.getItem(SHOW_MINE) === "1");

  if (!data) return null;
  const priceOf = (id: string) => data.costs.find((c) => c.itemId === id);

  function edit(it: Item) {
    const c = priceOf(it.id);
    setPasting(false);
    setEditing({
      id: it.id,
      value: { ...it.booking!, title: it.title, startTime: it.startTime, note: it.note, price: c?.plannedAmount ?? null, currency: c?.currency ?? trip.currency },
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="hidden font-serif text-3xl lg:block">Bookings</h1>
        <p className="text-sm text-muted">In date order. Opens with no signal.</p>
      </div>

      <Toggle
        label="Show my documents"
        hint="From your profile"
        checked={showMine}
        onChange={(v) => {
          setShowMine(v);
          localStorage.setItem(SHOW_MINE, v ? "1" : "0");
        }}
      />

      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">This trip</h2>

      {!editing && !pasting && (
        <div>
          {/* Paste text and Upload PDF, side by side and equal (Mahlet, 25 Dec). */}
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" className={`${card} flex flex-col items-start gap-1.5 text-left`} onClick={() => setPasting(true)}>
              <ClipboardTextIcon size={26} className="text-[var(--sj-olive)]" />
              <span className="font-serif text-[17px]">Paste text</span>
              <span className="text-xs text-muted">Copy the booking email and paste it</span>
            </button>
            <button type="button" className={`${card} flex flex-col items-start gap-1.5 text-left`} onClick={() => pdfRef.current?.click()} disabled={reading}>
              <FilePdfIcon size={26} className="text-[var(--sj-olive)]" />
              <span className="font-serif text-[17px]">{reading ? "Reading…" : "Upload PDF"}</span>
              <span className="text-xs text-muted">A ticket or confirmation file</span>
            </button>
          </div>
          <input
            ref={pdfRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f && isPdf(f)) void readPdf(f);
            }}
          />
          <p className="mt-2 text-center text-xs text-muted">You can also share a PDF to Sojournal from your mail or files app.</p>
        </div>
      )}

      {pasting && (
        <PasteBox
          trip={trip}
          onCancel={() => setPasting(false)}
          onRead={(v) => {
            setPasting(false);
            setEditing({ value: v, source: "Read from the pasted email" });
          }}
        />
      )}

      {editing && (
        <BookingForm
          trip={trip}
          initial={editing.value}
          initialFiles={editing.files}
          source={editing.source}
          itemId={editing.id}
          onDone={() => setEditing(null)}
        />
      )}

      {data.items.length ? (
        <ul className="space-y-2">
          {data.items.map((it) => (
            <BookingCard key={it.id} trip={trip} item={it} price={priceOf(it.id)} docs={data.docs.filter((d) => d.itemId === it.id).length} onEdit={() => edit(it)} />
          ))}
        </ul>
      ) : (
        !editing && !pasting && <p className="text-sm text-muted">No bookings yet. Paste an email or upload a PDF.</p>
      )}

      {!editing && !pasting && (
        <button
          type="button"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full border border-dashed border-ink/25 text-sm font-medium text-[var(--sj-olive)]"
          onClick={() => setEditing({ value: emptyInput(trip) })}
        >
          <Plus size={16} /> Add a booking by hand
        </button>
      )}

      <Documents trip={trip} docs={data.docs} bookings={data.items} />

      {showMine && <MyDocs docs={data.mine} />}
    </div>
  );
}

function BookingCard({
  trip,
  item,
  price,
  docs,
  onEdit,
}: {
  trip: Trip;
  item: Item;
  price?: { plannedAmount: number | null; currency: string };
  docs: number;
  onEdit: () => void;
}) {
  const b = item.booking!;
  const [copied, setCopied] = useState(false);
  const when = [
    b.date ? prettyDate(b.date) : "No date yet",
    item.startTime,
    b.endDate && b.endDate !== b.date ? `until ${prettyDate(b.endDate)}${b.endTime ? ` ${b.endTime}` : ""}` : b.endTime ? `to ${b.endTime}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className={card}>
      <div className="flex items-start gap-3">
        <DocIcon booking={b.kind} />
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug">{item.title}</p>
          <p className="text-sm text-muted">{when}</p>
          {(b.from || b.to) && <p className="text-sm">{[b.from, b.to].filter(Boolean).join(" → ")}</p>}
          <p className="text-sm text-muted">
            {[b.provider && b.provider !== item.title ? b.provider : null, price?.plannedAmount != null ? formatMoney(price.plannedAmount, price.currency) : null, docs ? `${docs} document${docs > 1 ? "s" : ""}` : null]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {b.ref && (
            <button
              className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-cream/70 px-2.5 py-1 font-mono text-sm"
              onClick={async () => {
                await navigator.clipboard?.writeText(b.ref).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              aria-label={`Copy booking number ${b.ref}`}
            >
              {b.ref} <Copy size={12} /> {copied && <span className="font-sans text-xs text-muted">Copied</span>}
            </button>
          )}
        </div>
        <button className="rounded-full p-1.5 text-muted hover:bg-cream" aria-label={`Edit ${item.title}`} onClick={onEdit}>
          <Pencil size={16} />
        </button>
      </div>
      {!item.dayId && b.date && !trip.startDate && <p className="mt-2 text-xs text-muted">It goes onto its day once the trip has dates.</p>}
    </li>
  );
}

function PasteBox({ trip, onCancel, onRead }: { trip: Trip; onCancel: () => void; onRead: (v: BookingInput) => void }) {
  const [text, setText] = useState("");
  return (
    <section className={`${card} space-y-3`}>
      <p className="font-medium">Paste the booking email</p>
      <p className="text-sm text-muted">Paste the confirmation email. It stays on your phone. Check it before saving.</p>
      <textarea className={`${input} min-h-40`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the email here" aria-label="Confirmation email" />
      <div className="flex gap-2">
        <button
          className={btnPrimary}
          disabled={!text.trim()}
          onClick={() => onRead(readBooking(trip, text))}
        >
          Fill in the booking
        </button>
        <button className={btnGhost} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </section>
  );
}

function BookingForm({
  trip,
  initial,
  initialFiles,
  source,
  itemId,
  onDone,
}: {
  trip: Trip;
  initial: BookingInput;
  initialFiles?: File[];
  /** Where the details came from, shown on top so the traveller knows to check them. */
  source?: string;
  itemId?: string;
  onDone: () => void;
}) {
  const [v, setV] = useState<BookingInput>(initial);
  const [priceText, setPriceText] = useState(initial.price != null ? String(initial.price) : "");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>(initialFiles ?? []);
  const set = (c: Partial<BookingInput>) => setV((p) => ({ ...p, ...c }));
  const stay = v.kind === "stay";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const n = priceText.trim() === "" ? null : Number(priceText.replace(",", "."));
      const item = await saveBooking(trip, { ...v, price: n != null && Number.isFinite(n) ? n : null }, itemId);
      if (files.length) await addDocs(trip.id, files, { itemId: item.id, kind: v.kind === "flight" || v.kind === "train" || v.kind === "bus" || v.kind === "ferry" || v.kind === "event" ? "ticket" : "booking" });
      onDone();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${card} space-y-4`}>
      {source && (
        <div>
          <p className="font-serif text-lg">Check this booking</p>
          <p className="text-xs text-muted">{source}. Fix anything, then save.</p>
        </div>
      )}
      <div>
        <p className={label}>What is it?</p>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Kind of booking">
          {BOOKING_KINDS.map((k) => (
            <button
              type="button"
              key={k}
              role="radio"
              aria-checked={v.kind === k}
              onClick={() => set({ kind: k })}
              className={`rounded-full border px-3 py-1.5 text-sm ${v.kind === k ? "border-ink bg-ink text-paper" : "border-ink/15 bg-card/80"}`}
            >
              {BOOKING_EMOJI[k]} {BOOKING_LABEL[k]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={label} htmlFor="bk-title">Name</label>
        <input id="bk-title" className={input} value={v.title ?? ""} onChange={(e) => set({ title: e.target.value })} placeholder={bookingTitle(v)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="bk-prov">{stay ? "Place" : v.kind === "flight" ? "Airline or flight" : "Company"}</label>
          <input id="bk-prov" className={input} value={v.provider} onChange={(e) => set({ provider: e.target.value })} placeholder={stay ? "Casa Azul" : v.kind === "flight" ? "ET 628" : ""} />
        </div>
        <div>
          <label className={label} htmlFor="bk-ref">Booking number</label>
          <input id="bk-ref" className={`${input} font-mono`} value={v.ref} onChange={(e) => set({ ref: e.target.value })} autoCapitalize="characters" />
        </div>
      </div>
      {!stay && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="bk-from">From</label>
            <input id="bk-from" className={input} value={v.from} onChange={(e) => set({ from: e.target.value })} />
          </div>
          <div>
            <label className={label} htmlFor="bk-to">To</label>
            <input id="bk-to" className={input} value={v.to} onChange={(e) => set({ to: e.target.value })} />
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="bk-date">{stay ? "Check in" : "Date"}</label>
          <input id="bk-date" type="date" className={input} value={v.date ?? ""} onChange={(e) => set({ date: e.target.value || null })} />
        </div>
        <div>
          <label className={label} htmlFor="bk-time">{stay ? "From (time)" : "Leaves or starts"}</label>
          <input id="bk-time" type="time" className={input} value={v.startTime ?? ""} onChange={(e) => set({ startTime: e.target.value || null })} />
        </div>
        <div>
          <label className={label} htmlFor="bk-end">{stay ? "Check out" : "Arrives (date)"}</label>
          <input id="bk-end" type="date" className={input} value={v.endDate ?? ""} onChange={(e) => set({ endDate: e.target.value || null })} />
        </div>
        <div>
          <label className={label} htmlFor="bk-endt">{stay ? "By (time)" : "Arrives or ends"}</label>
          <input id="bk-endt" type="time" className={input} value={v.endTime ?? ""} onChange={(e) => set({ endTime: e.target.value || null })} />
        </div>
      </div>
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <div>
          <label className={label} htmlFor="bk-price">Price</label>
          <input id="bk-price" inputMode="decimal" className={input} value={priceText} onChange={(e) => setPriceText(e.target.value)} placeholder="Optional" />
        </div>
        <div>
          <label className={label} htmlFor="bk-cur">Currency</label>
          <CurrencySelect id="bk-cur" value={v.currency} onChange={(c) => set({ currency: c })} label="Currency" />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="bk-note">Note</label>
        <textarea id="bk-note" className={`${input} min-h-16`} value={v.note ?? ""} onChange={(e) => set({ note: e.target.value })} placeholder="Seat, room, what's included" />
      </div>
      <div>
        <input ref={fileRef} type="file" multiple accept="application/pdf,image/*" className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
        <button type="button" className="inline-flex items-center gap-1.5 text-sm text-accent" onClick={() => fileRef.current?.click()}>
          <Paperclip size={15} /> {files.length ? `${files.length} file${files.length > 1 ? "s" : ""} to attach` : "Attach the ticket or confirmation"}
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={btnPrimary} type="submit" disabled={busy}>
          {itemId ? "Save changes" : "Save booking"}
        </button>
        <button className={btnGhost} type="button" onClick={onDone}>
          Cancel
        </button>
        {itemId && (
          <button
            type="button"
            className="ml-auto inline-flex items-center gap-1.5 text-sm text-accent"
            onClick={async () => {
              if (!confirm("Delete this booking? Its documents stay in the trip.")) return;
              await deleteBooking(itemId);
              onDone();
            }}
          >
            <Trash2 size={15} /> Delete
          </button>
        )}
      </div>
    </form>
  );
}

function Documents({ trip, docs, bookings }: { trip: Trip; docs: { id: string; name: string; kind: DocKind; size: number; itemId: string | null }[]; bookings: Item[] }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  return (
    <section className="space-y-3">
      <div>
        <h2 className="font-serif text-2xl">Documents</h2>
        <p className="text-sm text-muted">Phone only. Never backed up or shared.</p>
      </div>
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="application/pdf,image/*,.doc,.docx,.txt"
        className="hidden"
        onChange={async (e) => {
          const r = await addDocs(trip.id, Array.from(e.target.files ?? []));
          setMsg(r.tooBig.length ? `Too big to keep (over 25 MB): ${r.tooBig.join(", ")}` : "");
          if (fileRef.current) fileRef.current.value = "";
        }}
      />
      <button className={`${btnGhost} w-full`} onClick={() => fileRef.current?.click()}>
        <FileText size={16} /> Add documents
      </button>
      {msg && <p className="text-sm text-accent">{msg}</p>}
      {docs.length > 0 && (
        <ul className="space-y-2.5">
          {docs.map((d) => (
            <DocCard
              key={d.id}
              icon={<DocIcon doc={d.kind} />}
              title={docTitle(d.name)}
              sub={`${DOC_LABEL[d.kind]} · ${sizeLabel(d.size)}`}
              onOpen={() => openDoc(d.id)}
              right={
                <button className="rounded-full p-2 text-muted hover:bg-cream" aria-label={`Delete ${d.name}`} onClick={() => confirm(`Delete ${d.name} from this phone?`) && removeDoc(d.id)}>
                  <Trash2 size={15} />
                </button>
              }
            >
              <div className="mt-2 grid grid-cols-2 gap-2">
                <select aria-label={`Kind of ${d.name}`} className="rounded-full border border-ink/15 bg-card px-3 py-1.5 text-sm" value={d.kind} onChange={(e) => updateDoc(d.id, { kind: e.target.value as DocKind })}>
                  {DOC_KINDS.map((k) => (
                    <option key={k} value={k}>{DOC_LABEL[k]}</option>
                  ))}
                </select>
                <select aria-label={`Booking for ${d.name}`} className="rounded-full border border-ink/15 bg-card px-3 py-1.5 text-sm" value={d.itemId ?? ""} onChange={(e) => updateDoc(d.id, { itemId: e.target.value || null })}>
                  <option value="">Not tied to a booking</option>
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>{b.title}</option>
                  ))}
                </select>
              </div>
              {PERSONAL_KINDS.includes(d.kind) && d.kind !== "other" && (
                <button className="mt-2 text-sm font-medium text-[var(--sj-olive)]" onClick={() => moveDoc(d.id, MY_DOCS)}>
                  Move to My documents
                </button>
              )}
            </DocCard>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The person's own documents, shown in a trip when the switch is on. Edited in the profile. */
function MyDocs({ docs }: { docs: { id: string; name: string; kind: DocKind; expires?: string | null }[] }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">My documents</h2>
      {docs.length ? (
        <ul className="space-y-2.5">
          {docs.map((d) => (
            <DocCard key={d.id} icon={<DocIcon doc={d.kind} />} title={docTitle(d.name)} sub={expiresLabel(d.expires) ?? DOC_LABEL[d.kind]} onOpen={() => openDoc(d.id)} right={<MineTag />} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">None yet.</p>
      )}
      <button className="text-sm font-medium text-[var(--sj-olive)]" onClick={() => go("docs")}>
        {docs.length ? "Edit in your profile" : "Add them in your profile"}
      </button>
    </section>
  );
}
