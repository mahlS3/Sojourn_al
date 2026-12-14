"use client";

import { ArrowSquareOutIcon, CameraIcon, TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { importPhoto } from "@/lib/journal/media";
import { hostOf, mapsLink } from "@/lib/journal/links";
import { money, nowIso, shortDate, uid } from "@/lib/journal/time";
import { ITEM_TYPES, STATUSES, VERDICTS, type Item, type Media, type TripDoc } from "@/lib/journal/types";
import { cn } from "@/lib/utils";
import AttachmentList from "./AttachmentList";
import { Sheet, Stars, StoredImage, chip, field, label } from "./ui";

export default function ItemSheet({
  doc,
  itemId,
  update,
  onClose,
  onOpenPhoto,
}: {
  doc: TripDoc;
  itemId: string | null;
  update: (fn: (d: TripDoc) => void) => void;
  onClose: () => void;
  onOpenPhoto: (mediaId: string) => void;
}) {
  const item = doc.items.find((i) => i.id === itemId);
  const [busy, setBusy] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  if (!item) return null;

  const place = doc.places.find((p) => p.id === item.placeId);
  const photos = doc.media.filter((m) => m.itemId === item.id);
  const day = doc.days.find((d) => d.id === item.dayId);
  const reviewable = item.status === "done" || !!item.review;

  const set = (fn: (i: Item, d: TripDoc) => void) =>
    update((d) => {
      const it = d.items.find((x) => x.id === item.id);
      if (!it) return;
      fn(it, d);
      it.updatedAt = nowIso();
    });

  const setPlaceName = (name: string) =>
    set((it, d) => {
      const existing = d.places.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
      if (existing && existing.id !== it.placeId) {
        it.placeId = existing.id;
        return;
      }
      const cur = d.places.find((p) => p.id === it.placeId);
      if (!name.trim()) {
        it.placeId = undefined;
      } else if (cur && d.items.filter((x) => x.placeId === cur.id).length <= 1) {
        cur.name = name;
      } else {
        const p = { id: uid(), name };
        d.places.push(p);
        it.placeId = p.id;
      }
    });

  const num = (v: string) => (v === "" ? undefined : Number(v));

  return (
    <Sheet open onClose={onClose} title={item.title || "Untitled"} wide>
      <div className="space-y-5">
        <div>
          <label className={label} htmlFor="it-title">Title</label>
          <input id="it-title" className={field} value={item.title} onChange={(e) => set((it) => void (it.title = e.target.value))} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="it-type">Type</label>
            <select id="it-type" className={field} value={item.type} onChange={(e) => set((it) => void (it.type = e.target.value as Item["type"]))}>
              {ITEM_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className={label} htmlFor="it-status">Status</label>
            <select id="it-status" className={field} value={item.status} onChange={(e) => set((it) => void (it.status = e.target.value as Item["status"]))}>
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className={label} htmlFor="it-day">Day</label>
            <select id="it-day" className={field} value={item.dayId ?? ""} onChange={(e) => set((it) => void (it.dayId = e.target.value || null))}>
              <option value="">Inbox (no day yet)</option>
              {doc.days.map((d, i) => <option key={d.id} value={d.id}>Day {String(i + 1).padStart(2, "0")} · {shortDate(d.date)}{d.title ? ` · ${d.title}` : ""}</option>)}
            </select>
          </div>
          <div>
            <label className={label} htmlFor="it-start">Start</label>
            <input id="it-start" type="time" className={field} value={item.start ?? ""} onChange={(e) => set((it) => void (it.start = e.target.value || undefined))} />
          </div>
          <div>
            <label className={label} htmlFor="it-end">End</label>
            <input id="it-end" type="time" className={field} value={item.end ?? ""} onChange={(e) => set((it) => void (it.end = e.target.value || undefined))} />
          </div>
        </div>

        <div className={cn("rounded-xl border px-4 py-3", item.hardTime && !item.hardTimeChecked ? "border-accent/40 bg-accent/5" : "border-ink/10 bg-white")}>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={item.hardTime} onChange={(e) => set((it) => void (it.hardTime = e.target.checked))} className="size-4 accent-[var(--accent)]" />
            Hard time (a last boat, a closing gate, a flight)
          </label>
          {item.hardTime && (
            <label className="mt-2 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={item.hardTimeChecked} onChange={(e) => set((it) => void (it.hardTimeChecked = e.target.checked))} className="size-4 accent-[var(--accent)]" />
              I&apos;ve checked this time
              {!item.hardTimeChecked && <span className={cn(chip, "bg-accent text-cream")}><WarningIcon weight="bold" /> unchecked</span>}
            </label>
          )}
        </div>

        <div>
          <label className={label} htmlFor="it-place">Place</label>
          <div className="flex gap-2">
            <input id="it-place" list="trip-places" className={field} placeholder="Where is it?" value={place?.name ?? ""} onChange={(e) => setPlaceName(e.target.value)} />
            {place && (
              <a href={mapsLink(place)} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-ink/15 bg-white px-3 text-sm hover:border-accent/50 hover:text-accent">
                Maps <ArrowSquareOutIcon className="size-4" />
              </a>
            )}
          </div>
          <datalist id="trip-places">
            {doc.places.map((p) => <option key={p.id} value={p.name} />)}
          </datalist>
        </div>

        {item.link && (
          <a href={item.link.url} target="_blank" rel="noopener noreferrer" className="flex gap-3 overflow-hidden rounded-xl border border-ink/10 bg-white p-2 hover:border-accent/40">
            {item.link.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.link.image} alt="" className="size-16 shrink-0 rounded-lg object-cover" referrerPolicy="no-referrer" />
            )}
            <span className="min-w-0 py-1">
              <span className="block truncate text-sm font-medium">{item.link.title ?? item.link.url}</span>
              <span className="block truncate text-xs text-muted">{item.link.siteName ?? hostOf(item.link.url)}</span>
            </span>
          </a>
        )}

        <div>
          <label className={label} htmlFor="it-note">Note</label>
          <textarea id="it-note" rows={3} className={field} value={item.note} onChange={(e) => set((it) => void (it.note = e.target.value))} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="it-planned">Planned cost ({doc.trip.currency})</label>
            <input id="it-planned" type="number" inputMode="decimal" min="0" className={field} value={item.plannedCost ?? ""} onChange={(e) => set((it) => void (it.plannedCost = num(e.target.value)))} />
          </div>
          <div>
            <label className={label} htmlFor="it-actual">Actual cost ({doc.trip.currency})</label>
            <input id="it-actual" type="number" inputMode="decimal" min="0" className={field} value={item.actualCost ?? ""} onChange={(e) => set((it) => void (it.actualCost = num(e.target.value)))} />
          </div>
          {item.plannedCost != null && item.actualCost != null && item.actualCost !== item.plannedCost && (
            <p className="col-span-2 -mt-1 text-xs text-muted">
              {item.actualCost > item.plannedCost ? "Over" : "Under"} plan by {money(Math.abs(item.actualCost - item.plannedCost), doc.trip.currency)}
            </p>
          )}
        </div>

        <div>
          <span className={label}>Booking files and tickets</span>
          <AttachmentList items={item.attachments} onChange={(next) => set((it) => void (it.attachments = next))} />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className={label}>Photos</span>
            <button type="button" disabled={busy} onClick={() => photoInput.current?.click()} className="inline-flex items-center gap-1 text-xs font-medium text-accent disabled:opacity-50">
              <CameraIcon className="size-4" /> {busy ? "Adding…" : "Add photos"}
            </button>
            <input
              ref={photoInput}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? []);
                if (!files.length) return;
                setBusy(true);
                const added: Media[] = [];
                for (const f of files) {
                  const m = await importPhoto(f, doc, { forceDayDate: day?.date });
                  m.itemId = item.id;
                  m.placeId ??= item.placeId;
                  added.push(m);
                }
                update((d) => void d.media.push(...added));
                setBusy(false);
                e.target.value = "";
              }}
            />
          </div>
          {photos.length ? (
            <div className="grid grid-cols-4 gap-2">
              {photos.map((m) => (
                <button key={m.id} type="button" onClick={() => onOpenPhoto(m.id)} className="relative overflow-hidden rounded-lg">
                  <StoredImage mediaId={m.id} className="aspect-square w-full" />
                  {item.review?.photoId === m.id && <span className="absolute left-1 top-1 rounded bg-navy/80 px-1 text-[10px] text-cream">review</span>}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted">No photos yet.</p>
          )}
        </div>

        {reviewable ? (
          <div className="rounded-2xl border border-mustard/40 bg-cream/50 p-4">
            <h3 className="font-serif text-lg italic">Your review</h3>
            <div className="mt-2"><Stars value={item.review?.rating ?? 0} onChange={(n) => set((it) => void (it.review = { whatIHad: "", thoughts: "", ...it.review, rating: n }))} /></div>
            <div className="mt-3 space-y-3">
              <div>
                <label className={label} htmlFor="rv-had">What you had</label>
                <input id="rv-had" className={field} value={item.review?.whatIHad ?? ""} onChange={(e) => set((it) => void (it.review = { rating: 0, thoughts: "", ...it.review, whatIHad: e.target.value }))} />
              </div>
              <div>
                <label className={label} htmlFor="rv-thoughts">Your thoughts</label>
                <textarea id="rv-thoughts" rows={2} className={field} value={item.review?.thoughts ?? ""} onChange={(e) => set((it) => void (it.review = { rating: 0, whatIHad: "", ...it.review, thoughts: e.target.value }))} />
              </div>
              <div>
                <span className={label}>Verdict</span>
                <div className="flex gap-2">
                  {VERDICTS.map((v) => (
                    <button
                      key={v.value}
                      type="button"
                      onClick={() => set((it) => void (it.review = { rating: 0, whatIHad: "", thoughts: "", ...it.review, verdict: it.review?.verdict === v.value ? undefined : v.value }))}
                      className={cn("rounded-full border px-3 py-1 text-sm", item.review?.verdict === v.value ? "border-navy bg-navy text-cream" : "border-ink/15 bg-white hover:border-accent/50")}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>
              {photos.length > 0 && (
                <div>
                  <span className={label}>The photo for this review</span>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {photos.map((m) => (
                      <button key={m.id} type="button" onClick={() => set((it) => void (it.review = { rating: 0, whatIHad: "", thoughts: "", ...it.review, photoId: m.id }))} className={cn("shrink-0 overflow-hidden rounded-lg ring-2", item.review?.photoId === m.id ? "ring-accent" : "ring-transparent")}>
                        <StoredImage mediaId={m.id} className="size-14" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => set((it) => void (it.status = "done"))} className="w-full rounded-xl border border-dashed border-ink/20 py-3 text-sm text-muted hover:border-accent/50 hover:text-accent">
            Been there? Mark it done to write a review
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (!confirm(`Delete "${item.title}"? Its photos stay on the day.`)) return;
            update((d) => {
              d.items = d.items.filter((x) => x.id !== item.id);
              for (const m of d.media) if (m.itemId === item.id) m.itemId = undefined;
            });
            onClose();
          }}
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-accent"
        >
          <TrashIcon className="size-4" /> Delete this item
        </button>
      </div>
    </Sheet>
  );
}
