"use client";

import { MapPinIcon, StarIcon, TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { deleteBlobs, forgetBlobUrl, bytes } from "@/lib/journal/store";
import { mapsLink } from "@/lib/journal/links";
import { hhmm, shortDate } from "@/lib/journal/time";
import type { Media, TripDoc } from "@/lib/journal/types";
import { Sheet, StoredImage, chip, field, label } from "./ui";

const SOURCE: Record<Media["dateSource"], string> = {
  exif_original: "from the photo's own date",
  exif_digitized: "from the photo's saved date",
  filename: "from the file name",
  file_date: "from the file's date, please check",
  item_match: "from the plan",
  manual: "set by you",
  none: "no date found",
};

export default function PhotoSheet({ doc, mediaId, update, onClose }: { doc: TripDoc; mediaId: string | null; update: (fn: (d: TripDoc) => void) => void; onClose: () => void }) {
  const m = doc.media.find((x) => x.id === mediaId);
  if (!m) return null;
  const set = (fn: (x: Media) => void) =>
    update((d) => {
      const x = d.media.find((y) => y.id === m.id);
      if (x) fn(x);
    });
  const day = doc.days.find((d) => d.date === m.date);
  const itemsOnDay = day ? doc.items.filter((i) => i.dayId === day.id) : [];

  return (
    <Sheet open onClose={onClose} title={m.caption || "Photo"} wide>
      <div className="space-y-4">
        <StoredImage mediaId={m.id} size="preview" alt={m.caption ?? ""} className="max-h-[50dvh] w-full rounded-xl bg-cream object-contain" />
        <p className="text-xs text-muted">
          {m.date ? `${shortDate(m.date)}${m.time ? ` · ${hhmm(m.time)}` : ""}` : "Undated"} · {SOURCE[m.dateSource]}
          {m.tzOffset ? ` · taken at UTC${m.tzOffset}, moved to trip time` : ""} · {bytes(m.size)} · private
        </p>
        {m.check && (
          <p className={`${chip} bg-mustard/25 text-ink`}>
            <WarningIcon /> This date came from the file, not the camera. Check it.
            <button type="button" className="ml-1 underline" onClick={() => set((x) => void (x.check = false))}>It&apos;s right</button>
          </p>
        )}
        <div>
          <label className={label} htmlFor="ph-cap">Caption</label>
          <input id="ph-cap" className={field} value={m.caption ?? ""} onChange={(e) => set((x) => void (x.caption = e.target.value))} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="ph-day">Day</label>
            <select
              id="ph-day"
              className={field}
              value={m.date ?? ""}
              onChange={(e) =>
                set((x) => {
                  x.date = e.target.value || null;
                  x.dateSource = x.date ? "manual" : "none";
                  x.check = false;
                  x.itemId = undefined;
                  if (!x.date) x.time = null;
                })
              }
            >
              <option value="">Undated pile</option>
              {doc.days.map((d, i) => <option key={d.id} value={d.date}>Day {String(i + 1).padStart(2, "0")} · {shortDate(d.date)}</option>)}
            </select>
          </div>
          <div>
            <label className={label} htmlFor="ph-time">Time</label>
            <input id="ph-time" type="time" disabled={!m.date} className={field} value={hhmm(m.time)} onChange={(e) => set((x) => { x.time = e.target.value ? `${e.target.value}:00` : null; x.dateSource = "manual"; })} />
          </div>
          {day && (
            <div className="col-span-2">
              <label className={label} htmlFor="ph-item">Belongs to</label>
              <select id="ph-item" className={field} value={m.itemId ?? ""} onChange={(e) => set((x) => void (x.itemId = e.target.value || undefined))}>
                <option value="">Just the day</option>
                {itemsOnDay.map((i) => <option key={i.id} value={i.id}>{i.start ? `${i.start} · ` : ""}{i.title}</option>)}
              </select>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          {m.lat != null && m.lng != null && (
            <a className="inline-flex items-center gap-1 text-accent hover:underline" href={mapsLink({ lat: m.lat, lng: m.lng })} target="_blank" rel="noopener noreferrer">
              <MapPinIcon /> Where it was taken
            </a>
          )}
          <button type="button" onClick={() => update((d) => void (d.trip.coverMediaId = m.id))} className="inline-flex items-center gap-1 hover:text-accent">
            <StarIcon weight={doc.trip.coverMediaId === m.id ? "fill" : "regular"} /> {doc.trip.coverMediaId === m.id ? "Trip cover" : "Make it the trip cover"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!confirm("Delete this photo from the trip and this device?")) return;
              const keys = [`${m.id}:thumb`, `${m.id}:preview`, `${m.id}:orig`];
              deleteBlobs(keys);
              keys.forEach(forgetBlobUrl);
              update((d) => {
                d.media = d.media.filter((x) => x.id !== m.id);
                if (d.trip.coverMediaId === m.id) d.trip.coverMediaId = undefined;
                for (const i of d.items) if (i.review?.photoId === m.id) i.review.photoId = undefined;
              });
              onClose();
            }}
            className="inline-flex items-center gap-1 text-muted hover:text-accent"
          >
            <TrashIcon /> Delete
          </button>
        </div>
      </div>
    </Sheet>
  );
}
