"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ExternalLink, ImagePlus, MapPin, Star, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { db, patch, remove, save, uuid } from "../db";
import { googleMapsLinkFor, parseGoogleMapsUrl } from "../links";
import { importPhotos } from "../media";
import { prettyDate } from "../time";
import { addPlace, OWNER } from "../trip";
import { ITEM_STATUSES, ITEM_TYPES, type Day, type Item, type Trip, type Verdict } from "../types";
import { STATUS_LABEL, TYPE_LABEL, Thumb, btnGhost, input, label } from "./bits";
import { go } from "./hooks";

export default function ItemDetail({ trip, itemId, days }: { trip: Trip; itemId: string; days: Day[] }) {
  const data = useLiveQuery(async () => {
    const d = db();
    const item = await d.items.get(itemId);
    if (!item || item.deleted) return null;
    const place = item.placeId ? await d.places.get(item.placeId) : undefined;
    const review = (await d.reviews.where("itemId").equals(itemId).toArray()).find((r) => !r.deleted);
    const cost = (await d.costs.where("itemId").equals(itemId).toArray()).find((c) => !c.deleted);
    const links = (await d.mediaLinks.where("targetId").equals(itemId).toArray()).filter((l) => !l.deleted);
    const media = (await d.media.bulkGet(links.map((l) => l.mediaId))).filter((m) => m && !m.deleted);
    return { item, place, review, cost, media: media as NonNullable<(typeof media)[number]>[] };
  }, [itemId]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [placeInput, setPlaceInput] = useState("");

  if (data === undefined) return null;
  if (data === null) return <p className="text-muted">This item was deleted.</p>;
  const { item, place, review, cost, media } = data;
  const day = days.find((d) => d.id === item.dayId);
  const set = (c: Partial<Item>) => patch("items", item.id, c);

  async function setCost(field: "plannedAmount" | "actualAmount", raw: string) {
    const n = raw.trim() === "" ? null : Number(raw.replace(",", "."));
    if (n !== null && !Number.isFinite(n)) return;
    if (cost) await patch("costs", cost.id, { [field]: n, dayId: item.dayId });
    else
      await save("costs", {
        id: uuid(),
        tripId: trip.id,
        dayId: item.dayId,
        itemId: item.id,
        payerId: OWNER,
        plannedAmount: field === "plannedAmount" ? n : null,
        actualAmount: field === "actualAmount" ? n : null,
        currency: trip.currency,
        note: "",
      });
  }

  async function setReview(c: { rating?: number | null; whatIHad?: string; thoughts?: string; verdict?: Verdict | null }) {
    if (review) await patch("reviews", review.id, c);
    else
      await save("reviews", {
        id: uuid(),
        tripId: trip.id,
        itemId: item.id,
        rating: null,
        whatIHad: "",
        thoughts: "",
        verdict: null,
        ...c,
      });
  }

  async function savePlace() {
    const v = placeInput.trim();
    if (!v) return;
    const parsed = /^https?:\/\//.test(v) ? parseGoogleMapsUrl(v) : null;
    const p = await addPlace(trip.id, {
      name: parsed?.name ?? (/^https?:\/\//.test(v) ? item.title : v),
      lat: parsed?.lat ?? null,
      lng: parsed?.lng ?? null,
      googleMapsUrl: /^https?:\/\//.test(v) ? v : null,
    });
    await set({ placeId: p.id });
    setPlaceInput("");
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setAdding(true);
    try {
      await importPhotos(trip, Array.from(files), { itemId: item.id, fallbackDayId: item.dayId });
    } finally {
      setAdding(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const reviewable = item.status === "done" || ["food", "place", "stay", "activity"].includes(item.type);
  const mapsLink = place ? googleMapsLinkFor(place) : null;

  return (
    <div className="space-y-6">
      <button className="text-sm text-muted" onClick={() => history.back()}>
        ← Back
      </button>

      <input
        className="w-full bg-transparent font-serif text-3xl leading-tight outline-none"
        value={item.title}
        onChange={(e) => set({ title: e.target.value })}
        aria-label="Title"
      />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="ity">Type</label>
          <select id="ity" className={input} value={item.type} onChange={(e) => set({ type: e.target.value as Item["type"] })}>
            {ITEM_TYPES.map((t) => (
              <option key={t} value={t}>{TYPE_LABEL[t]}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="ist">Status</label>
          <select id="ist" className={input} value={item.status} onChange={(e) => set({ status: e.target.value as Item["status"] })}>
            {ITEM_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className={label} htmlFor="iday">Day</label>
        <select
          id="iday"
          className={input}
          value={item.dayId ?? ""}
          onChange={async (e) => {
            const dayId = e.target.value || null;
            await set({ dayId, status: dayId && item.status === "idea" ? "planned" : item.status });
            if (cost) await patch("costs", cost.id, { dayId });
          }}
        >
          <option value="">Inbox (no day yet)</option>
          {days.map((d, i) => (
            <option key={d.id} value={d.id}>
              Day {i + 1} · {prettyDate(d.date)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="its">Starts</label>
          <input id="its" type="time" className={input} value={item.startTime ?? ""} onChange={(e) => set({ startTime: e.target.value || null })} />
        </div>
        <div>
          <label className={label} htmlFor="ite">Ends</label>
          <input id="ite" type="time" className={input} value={item.endTime ?? ""} onChange={(e) => set({ endTime: e.target.value || null })} />
        </div>
      </div>

      <div className="rounded-2xl border border-ink/10 bg-white/60 p-4">
        <label className="flex items-center justify-between gap-3">
          <span>
            <span className="font-medium">Hard time</span>
            <span className="block text-xs text-muted">A last boat, a check-in cut-off, a train you can&apos;t miss</span>
          </span>
          <input type="checkbox" className="h-5 w-5" checked={item.hardTime} onChange={(e) => set({ hardTime: e.target.checked })} />
        </label>
        {item.hardTime && (
          <label className="mt-3 flex items-center justify-between gap-3 border-t border-ink/10 pt-3">
            <span className="text-sm">I&apos;ve checked this time is right</span>
            <input type="checkbox" className="h-5 w-5" checked={item.hardTimeChecked} onChange={(e) => set({ hardTimeChecked: e.target.checked })} />
          </label>
        )}
      </div>

      <div>
        <p className={label}>Place</p>
        {place ? (
          <div className="flex items-center gap-2 rounded-xl border border-ink/10 bg-white/70 p-3">
            <MapPin size={18} className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1 truncate">{place.name}</span>
            {mapsLink && (
              <a href={mapsLink} target="_blank" rel="noreferrer" className="text-sm text-accent underline">
                Directions
              </a>
            )}
            <button className="text-sm text-muted" onClick={() => set({ placeId: null })}>
              Remove
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              className={input}
              placeholder="Place name or Google Maps link"
              value={placeInput}
              onChange={(e) => setPlaceInput(e.target.value)}
            />
            <button className={btnGhost} onClick={savePlace}>
              Set
            </button>
          </div>
        )}
      </div>

      {item.url && (
        <a href={item.url} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-xl border border-ink/10 bg-white/70 p-3">
          {item.preview?.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.preview.image} alt="" className="h-14 w-14 rounded object-cover" referrerPolicy="no-referrer" />
          )}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{item.preview?.title ?? item.url}</span>
            <span className="block truncate text-xs text-muted">{item.preview?.siteName ?? new URL(item.url).hostname}</span>
          </span>
          <ExternalLink size={16} className="shrink-0 text-muted" />
        </a>
      )}

      <div>
        <label className={label} htmlFor="inote">Note</label>
        <textarea id="inote" className={`${input} min-h-24`} value={item.note} onChange={(e) => set({ note: e.target.value })} placeholder="Opening hours, which floor, who's coming" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="icp">Planned ({trip.currency})</label>
          <input id="icp" inputMode="decimal" className={input} defaultValue={cost?.plannedAmount ?? ""} onBlur={(e) => setCost("plannedAmount", e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="ica">Actual ({trip.currency})</label>
          <input id="ica" inputMode="decimal" className={input} defaultValue={cost?.actualAmount ?? ""} onBlur={(e) => setCost("actualAmount", e.target.value)} />
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className={label}>Photos</p>
          <button className="inline-flex items-center gap-1 text-sm text-accent" onClick={() => fileRef.current?.click()} disabled={adding}>
            <ImagePlus size={16} /> {adding ? "Adding…" : "Add"}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
        </div>
        {media.length ? (
          <div className="grid grid-cols-3 gap-1.5">
            {media.map((m) => (
              <div key={m.id} className="relative">
                <Thumb mediaId={m.id} className="aspect-square w-full rounded-md" />
                <button
                  aria-label={m.starred ? "Unstar" : "Star"}
                  className="absolute right-1 top-1 rounded-full bg-black/30 p-1 text-white"
                  onClick={() => patch("media", m.id, { starred: !m.starred })}
                >
                  <Star size={12} fill={m.starred ? "currentColor" : "none"} />
                </button>
                <button
                  className="absolute bottom-1 left-1 rounded bg-black/40 px-1.5 text-[10px] text-white"
                  onClick={() => patch("trips", trip.id, { coverMediaId: m.id })}
                >
                  {trip.coverMediaId === m.id ? "Cover" : "Make cover"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No photos on this yet.</p>
        )}
      </div>

      {reviewable && (
        <section className="rounded-2xl border border-ink/10 bg-[#fbf8f1] p-4">
          <p className="font-hand text-2xl text-accent">how was it?</p>
          <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={review?.rating === n}
                aria-label={`${n} star${n > 1 ? "s" : ""}`}
                onClick={() => setReview({ rating: review?.rating === n ? null : n })}
                className="p-1"
              >
                <Star size={26} className="text-amber-500" fill={(review?.rating ?? 0) >= n ? "currentColor" : "none"} />
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-3">
            <input className={input} placeholder="What I had" defaultValue={review?.whatIHad ?? ""} onBlur={(e) => setReview({ whatIHad: e.target.value })} />
            <textarea className={`${input} min-h-20`} placeholder="My thoughts" defaultValue={review?.thoughts ?? ""} onBlur={(e) => setReview({ thoughts: e.target.value })} />
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["go_back", "Go back"],
                  ["fine", "Fine"],
                  ["avoid", "Avoid"],
                ] as [Verdict, string][]
              ).map(([v, l]) => (
                <button
                  key={v}
                  onClick={() => setReview({ verdict: review?.verdict === v ? null : v })}
                  className={`rounded-full border px-3 py-2 text-sm ${review?.verdict === v ? "border-ink bg-ink text-paper" : "border-ink/15 bg-white/70"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <button
        className="inline-flex items-center gap-2 text-sm text-red-700"
        onClick={async () => {
          if (!confirm("Delete this item? Its photos stay in the trip.")) return;
          await remove("items", item.id);
          go(day ? `t/${trip.id}/d/${day.date}` : `t/${trip.id}/inbox`, true);
        }}
      >
        <Trash2 size={16} /> Delete item
      </button>
    </div>
  );
}
