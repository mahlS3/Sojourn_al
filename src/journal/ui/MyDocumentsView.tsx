"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { CaretRightIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { db } from "../db";
import { addDocs, DOC_LABEL, docTitle, expiresLabel, MY_DOCS, openDoc, removeDoc, updateDoc } from "../docs";
import { prettyDate } from "../time";
import { isBucketList } from "../trip";
import { DOC_KINDS, type DocKind, type DocRow, type Item, type Trip } from "../types";
import { ProfileButton } from "./AppNav";
import { go } from "./hooks";
import { DocCard, DocIcon } from "./kit";
import { btnOlive } from "./kit/surface";
import { placeName } from "./PlacesCarousel";

/**
 * The Documents tab (Mahlet, 26 Dec, frame 12): the person's own documents first (passport, ID,
 * insurance, for every trip), then each trip's documents grouped by trip, each with a way into
 * that trip's Trip documents page. Everything here stays on this phone.
 */
export default function MyDocumentsView() {
  return (
    <main className="min-h-dvh bg-[var(--sj-trips-bg)] px-5 pb-32 pt-6 text-[var(--sj-trips-fg)]">
      <div className="mx-auto max-w-md space-y-8">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-serif text-4xl tracking-tight">Documents</h1>
            <p className="mt-1 text-sm text-[var(--sj-trips-fg-soft)]">Phone only, so they open with no signal.</p>
          </div>
          <ProfileButton />
        </header>
        <MyDocuments />
        <TripDocuments />
      </div>
    </main>
  );
}

/** Each trip's documents and bookings, grouped by trip. */
function TripDocuments() {
  const groups = useLiveQuery(async () => {
    const [trips, docs, items] = await Promise.all([
      db().trips.toArray(),
      db().docs.toArray(),
      db().items.toArray(),
    ]);
    const docsBy = new Map<string, DocRow[]>();
    for (const d of docs) if (d.tripId !== MY_DOCS) docsBy.set(d.tripId, [...(docsBy.get(d.tripId) ?? []), d]);
    const booked = new Map<string, Item[]>();
    for (const i of items) if (!i.deleted && i.booking) booked.set(i.tripId, [...(booked.get(i.tripId) ?? []), i]);
    return trips
      .filter((t) => !t.deleted && (!isBucketList(t) || docsBy.has(t.id) || booked.has(t.id)))
      .sort((a, b) => (b.startDate || "").localeCompare(a.startDate || "") || b.updatedAt - a.updatedAt)
      .map((t) => ({
        trip: t,
        docs: (docsBy.get(t.id) ?? []).sort((a, b) => a.createdAt - b.createdAt),
        bookings: booked.get(t.id)?.length ?? 0,
      }));
  }, []);
  if (!groups) return null;
  return (
    <section className="space-y-4">
      <h2 className="font-serif text-2xl">Trip documents</h2>
      {groups.length === 0 && (
        <p className="text-sm text-[var(--sj-trips-fg-soft)]">Tickets and bookings you add to a trip show here.</p>
      )}
      {groups.map(({ trip, docs, bookings }) => (
        <TripGroup key={trip.id} trip={trip} docs={docs} bookings={bookings} />
      ))}
    </section>
  );
}

function TripGroup({ trip, docs, bookings }: { trip: Trip; docs: DocRow[]; bookings: number }) {
  const counts = [
    docs.length ? `${docs.length} ${docs.length === 1 ? "document" : "documents"}` : "",
    bookings ? `${bookings} ${bookings === 1 ? "booking" : "bookings"}` : "",
  ].filter(Boolean);
  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => go(`t/${trip.id}/bookings`)}
        className="flex min-h-12 w-full items-center gap-3 text-left"
        aria-label={`Open trip documents for ${placeName(trip)}`}
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{placeName(trip)}</span>
          <span className="block truncate text-sm text-[var(--sj-trips-fg-soft)]">
            {[trip.startDate ? `${prettyDate(trip.startDate, false)} – ${prettyDate(trip.endDate, false)}` : "No dates yet", counts.join(" · ") || "Nothing yet"].join(" · ")}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1 rounded-full border border-[var(--sj-outline)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--sj-olive)]">
          Open <CaretRightIcon size={12} weight="bold" aria-hidden />
        </span>
      </button>
      {docs.length > 0 && (
        <ul className="space-y-2.5">
          {docs.map((d) => (
            <DocCard key={d.id} icon={<DocIcon doc={d.kind} />} title={docTitle(d.name)} sub={DOC_LABEL[d.kind]} onOpen={() => openDoc(d.id)} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** The person's own documents (passport, ID, insurance…), kept in their profile for every trip. Phone only. */
function MyDocuments() {
  const docs = useLiveQuery(async () => (await db().docs.where("tripId").equals(MY_DOCS).toArray()).sort((a, b) => a.createdAt - b.createdAt), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <section>
      <div className="space-y-4">
        <div>
          <h2 className="font-serif text-2xl">My documents</h2>
          <p className="mt-0.5 text-sm text-[var(--sj-trips-fg-soft)]">Passport, ID, insurance. For every trip.</p>
        </div>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="application/pdf,image/*,.doc,.docx,.txt"
          className="hidden"
          onChange={async (e) => {
            const r = await addDocs(MY_DOCS, Array.from(e.target.files ?? []));
            setMsg(r.tooBig.length ? `Over 25 MB: ${r.tooBig.join(", ")}` : "");
            if (fileRef.current) fileRef.current.value = "";
          }}
        />
        {docs && docs.length > 0 && (
          <ul className="space-y-2.5">
            {docs.map((d) => (
              <DocCard
                key={d.id}
                icon={<DocIcon doc={d.kind} />}
                title={docTitle(d.name)}
                sub={expiresLabel(d.expires) ?? DOC_LABEL[d.kind]}
                onOpen={() => openDoc(d.id)}
                right={
                  <button type="button" className="rounded-full px-3 py-1.5 text-sm text-[var(--sj-olive)]" onClick={() => setEditing(editing === d.id ? null : d.id)}>
                    {editing === d.id ? "Done" : "Edit"}
                  </button>
                }
              >
                {editing === d.id && (
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[var(--sj-outline)] pt-3">
                    <input
                      aria-label={`Name of ${d.name}`}
                      className="col-span-2 rounded-full border border-[var(--sj-outline)] bg-white px-3 py-2 text-sm"
                      defaultValue={d.name}
                      onBlur={(e) => e.target.value.trim() && updateDoc(d.id, { name: e.target.value.trim() })}
                    />
                    <select aria-label={`Kind of ${d.name}`} className="rounded-full border border-[var(--sj-outline)] bg-white px-3 py-2 text-sm" value={d.kind} onChange={(e) => updateDoc(d.id, { kind: e.target.value as DocKind })}>
                      {DOC_KINDS.map((k) => (
                        <option key={k} value={k}>{DOC_LABEL[k]}</option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 rounded-full border border-[var(--sj-outline)] bg-white px-3 py-1 text-sm">
                      <span className="text-[var(--sj-trips-fg-soft)]">Expires</span>
                      <input type="month" aria-label={`Expiry of ${d.name}`} className="min-w-0 flex-1 bg-transparent" value={d.expires ?? ""} onChange={(e) => updateDoc(d.id, { expires: e.target.value || null })} />
                    </label>
                    <button
                      type="button"
                      className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-sm text-[#9B2C2C]"
                      onClick={() => confirm(`Delete ${d.name} from this phone?`) && removeDoc(d.id)}
                    >
                      <TrashIcon size={16} /> Delete
                    </button>
                  </div>
                )}
              </DocCard>
            ))}
          </ul>
        )}
        {docs && docs.length === 0 && <p className="text-sm text-[var(--sj-trips-fg-soft)]">Add your passport, ID or insurance once. Every trip can show them.</p>}
        <button className={`${btnOlive} w-full`} onClick={() => fileRef.current?.click()}>
          <PlusIcon size={18} /> Add a document
        </button>
        {msg && <p className="text-sm text-[#9B2C2C]">{msg}</p>}
      </div>
    </section>
  );
}
