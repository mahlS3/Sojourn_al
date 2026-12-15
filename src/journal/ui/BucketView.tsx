"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ExternalLink, ImagePlus, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { capturePaste } from "../capture";
import { db, patch, remove } from "../db";
import { findUrls } from "../links";
import { importPhotos } from "../media";
import { addItem } from "../trip";
import type { Item, ItemType, Trip } from "../types";
import { TYPE_EMOJI, Thumb, btnGhost } from "./bits";
import { go } from "./hooks";

/** The groups a bucket-list trip is planned in. "saved" holds links and notes not sorted yet. */
const GROUPS: { key: ItemType | "saved"; title: string; add: string; type: ItemType }[] = [
  { key: "saved", title: "Saved links", add: "Paste an Instagram or TikTok link", type: "link" },
  { key: "place", title: "Places to go", add: "Add a place", type: "place" },
  { key: "food", title: "Food to try", add: "Add a dish or a spot", type: "food" },
  { key: "activity", title: "Things to do", add: "Add an activity", type: "activity" },
  { key: "stay", title: "Places to stay", add: "Add a stay", type: "stay" },
];

const KIND_OPTIONS: { type: ItemType; label: string }[] = [
  { type: "link", label: "Just saved" },
  { type: "place", label: "Place to go" },
  { type: "food", label: "Food to try" },
  { type: "activity", label: "Thing to do" },
  { type: "stay", label: "Place to stay" },
];

const groupOf = (t: ItemType): ItemType | "saved" =>
  t === "place" || t === "food" || t === "activity" || t === "stay" ? t : "saved";

function useIdeas(tripId: string) {
  return useLiveQuery(
    async () =>
      (await db().items.where("tripId").equals(tripId).toArray())
        .filter((i) => !i.deleted && !i.dayId)
        .sort((a, b) => a.createdAt - b.createdAt),
    [tripId],
  );
}

/** A trip with no dates yet: places, food and things to do, plus a rough day-by-day plan. */
export default function BucketView({ trip }: { trip: Trip }) {
  const items = useIdeas(trip.id);
  const [mode, setMode] = useState<"kind" | "days">("kind");
  if (!items) return null;

  const maxDay = Math.max(0, ...items.map((i) => i.roughDay ?? 0));
  const dayCount = Math.max(3, maxDay + 1);

  return (
    <div className="space-y-6">
      <div>
        <p className="font-hand text-xl text-accent">bucket list</p>
        <h1 className="font-serif text-3xl">Plan {trip.title}</h1>
        <p className="text-sm text-muted">
          Collect links, places, food and things to do. Give it dates whenever the trip is real.
        </p>
      </div>

      <div className="inline-flex rounded-full border border-ink/15 bg-card p-1 text-sm" role="tablist">
        {(
          [
            ["kind", "By kind"],
            ["days", "Rough days"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={mode === k}
            onClick={() => setMode(k)}
            className={`rounded-full px-4 py-1.5 ${mode === k ? "bg-ink text-paper" : "text-muted hover:bg-cream/60"}`}
          >
            {l}
          </button>
        ))}
      </div>

      {mode === "kind" &&
        GROUPS.map((g) => {
          const list = items.filter((i) => groupOf(i.type) === g.key);
          return (
            <section key={g.key} className="space-y-2">
              <h2 className="font-serif text-xl">
                {g.title} <span className="text-sm text-muted">{list.length || ""}</span>
              </h2>
              <ul className="space-y-2">
                {list.map((it) => (
                  <IdeaCard key={it.id} trip={trip} item={it} dayCount={dayCount} />
                ))}
              </ul>
              <QuickAdd trip={trip} type={g.type} placeholder={g.add} />
            </section>
          );
        })}

      {mode === "days" && (
        <>
          {Array.from({ length: dayCount }, (_, n) => n + 1).map((n) => {
            const list = items.filter((i) => i.roughDay === n);
            return (
              <section key={n} className="space-y-2">
                <h2 className="font-serif text-xl">Day {n}</h2>
                {list.length === 0 && (
                  <p className="rounded-xl border border-dashed border-ink/15 px-3 py-3 text-sm text-muted">
                    Nothing yet. Pick “Day {n}” on any idea below.
                  </p>
                )}
                <ul className="space-y-2">
                  {list.map((it) => (
                    <IdeaCard key={it.id} trip={trip} item={it} dayCount={dayCount} />
                  ))}
                </ul>
              </section>
            );
          })}
          <section className="space-y-2">
            <h2 className="font-serif text-xl">Not on a day yet</h2>
            <ul className="space-y-2">
              {items
                .filter((i) => !i.roughDay)
                .map((it) => (
                  <IdeaCard key={it.id} trip={trip} item={it} dayCount={dayCount} />
                ))}
            </ul>
          </section>
          <p className="text-xs text-muted">When you add dates in trip settings, Day 1 becomes the first day of the trip, and so on.</p>
        </>
      )}
    </div>
  );
}

function IdeaCard({ trip, item, dayCount }: { trip: Trip; item: Item; dayCount: number }) {
  const img = item.preview?.image;
  return (
    <li className="rounded-2xl border border-ink/10 bg-card p-3 transition hover:bg-cream/30">
      <div className="flex items-start gap-3">
        <button className="shrink-0" onClick={() => go(`t/${trip.id}/i/${item.id}`)} aria-label={`Open ${item.title}`}>
          {img ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={img} alt="" referrerPolicy="no-referrer" className="h-14 w-14 rounded-lg object-cover" />
          ) : (
            <span className="grid h-14 w-14 place-items-center rounded-lg bg-cream/60 text-2xl">{TYPE_EMOJI[item.type]}</span>
          )}
        </button>
        <button className="min-w-0 flex-1 text-left" onClick={() => go(`t/${trip.id}/i/${item.id}`)}>
          <span className="block font-medium leading-snug">{item.title}</span>
          {item.preview?.title && item.preview.title !== item.title && (
            <span className="line-clamp-2 block text-sm text-muted">{item.preview.title}</span>
          )}
          {item.note && <span className="line-clamp-2 block text-sm text-muted">{item.note}</span>}
        </button>
        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer noopener"
            className="rounded-full p-1.5 text-muted hover:bg-cream"
            aria-label="Open the link"
          >
            <ExternalLink size={16} />
          </a>
        )}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <select
          aria-label={`Kind of ${item.title}`}
          className="min-w-0 flex-1 rounded-full border border-ink/15 bg-card px-3 py-1.5 text-sm"
          value={groupOf(item.type) === "saved" ? "link" : item.type}
          onChange={(e) => patch("items", item.id, { type: e.target.value as ItemType })}
        >
          {KIND_OPTIONS.map((k) => (
            <option key={k.type} value={k.type}>
              {k.label}
            </option>
          ))}
        </select>
        <select
          aria-label={`Rough day for ${item.title}`}
          className="w-28 rounded-full border border-ink/15 bg-card px-3 py-1.5 text-sm"
          value={item.roughDay ?? 0}
          onChange={(e) => patch("items", item.id, { roughDay: Number(e.target.value) || null })}
        >
          <option value={0}>Any day</option>
          {Array.from({ length: dayCount }, (_, n) => n + 1).map((n) => (
            <option key={n} value={n}>
              Day {n}
            </option>
          ))}
        </select>
        <button
          className="rounded-full p-1.5 text-muted hover:bg-cream"
          aria-label={`Remove ${item.title}`}
          onClick={() => remove("items", item.id)}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </li>
  );
}

function QuickAdd({ trip, type, placeholder }: { trip: Trip; type: ItemType; placeholder: string }) {
  const [text, setText] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText("");
    if (findUrls(t).length) {
      const made = await capturePaste(trip.id, null, t);
      // Maps links become places on their own; anything else takes this list's kind.
      if (type !== "link") for (const it of made) if (it.type !== "place") await patch("items", it.id, { type });
    } else {
      await addItem(trip.id, null, { title: t.slice(0, 120), note: t.length > 120 ? t : "", type, status: "idea" });
    }
  }
  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <input
        className="min-w-0 flex-1 rounded-full border border-dashed border-ink/20 bg-transparent px-4 py-2 text-sm outline-none focus:border-ink/40 focus:bg-card"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={`${placeholder}, or paste a link`}
        aria-label={placeholder}
      />
      <button type="submit" className="rounded-full p-2 text-muted hover:bg-cream" aria-label="Add">
        <Plus size={18} />
      </button>
    </form>
  );
}

/** Screenshots and pictures saved for a bucket-list trip. */
export function SavesView({ trip }: { trip: Trip }) {
  const media = useLiveQuery(
    async () =>
      (await db().media.where("tripId").equals(trip.id).toArray())
        .filter((m) => !m.deleted && !m.deviceOnly)
        .sort((a, b) => b.createdAt - a.createdAt),
    [trip.id],
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(`Adding 0 of ${files.length}…`);
    try {
      await importPhotos(trip, Array.from(files), { onProgress: (d, t) => setBusy(`Adding ${d} of ${t}…`) });
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  if (!media) return null;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-3xl">Saves</h1>
        <p className="text-sm text-muted">Screenshots and pictures of the place, kept for when you go.</p>
      </div>
      <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
      <button className={`${btnGhost} w-full`} onClick={() => fileRef.current?.click()} disabled={!!busy}>
        <ImagePlus size={18} /> {busy ?? "Add screenshots or pictures"}
      </button>
      {media.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/20 p-6 text-center text-muted">
          Nothing saved yet. Add screenshots from Instagram, TikTok or anywhere else.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {media.map((m) => (
            <li key={m.id} className="group relative">
              <Thumb mediaId={m.id} className="aspect-square w-full rounded-lg" alt={m.fileName} />
              <button
                className="absolute right-1 top-1 rounded-full bg-paper/90 p-1 text-muted opacity-80 hover:bg-cream group-hover:opacity-100"
                aria-label={`Remove ${m.fileName}`}
                onClick={async () => {
                  await remove("media", m.id);
                  await db().blobs.where("mediaId").equals(m.id).delete();
                }}
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
