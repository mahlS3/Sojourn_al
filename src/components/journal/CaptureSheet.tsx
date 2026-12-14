"use client";

import { CameraIcon, LinkIcon, NotePencilIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { findUrl, hostOf, linkKind, parseGoogleMaps } from "@/lib/journal/links";
import { importPhoto } from "@/lib/journal/media";
import { requestPersist } from "@/lib/journal/store";
import { nowIso, shortDate, uid } from "@/lib/journal/time";
import type { Item, ItemType, LinkPreview, Media, TripDoc } from "@/lib/journal/types";
import { cn } from "@/lib/utils";
import { Sheet, field, label } from "./ui";

type Tab = "photos" | "link" | "note";

export default function CaptureSheet({
  doc,
  update,
  open,
  onClose,
  dayId,
  initialText,
  onDone,
}: {
  doc: TripDoc;
  update: (fn: (d: TripDoc) => void) => void;
  open: boolean;
  onClose: () => void;
  dayId: string | null;
  initialText?: string;
  onDone: (message: string) => void;
}) {
  const [tab, setTab] = useState<Tab>(initialText ? "link" : "photos");
  useEffect(() => {
    if (open && initialText) setTab("link");
  }, [open, initialText]);

  return (
    <Sheet open={open} onClose={onClose} title="Add to the trip">
      <div className="mb-4 grid grid-cols-3 gap-1 rounded-full bg-ink/5 p-1 text-sm">
        {([
          ["photos", "Photos", CameraIcon],
          ["link", "Paste a link", LinkIcon],
          ["note", "Quick note", NotePencilIcon],
        ] as const).map(([value, name, Icon]) => (
          <button key={value} type="button" onClick={() => setTab(value)} className={cn("inline-flex items-center justify-center gap-1.5 rounded-full py-2", tab === value ? "bg-white font-medium shadow" : "text-muted")}>
            <Icon className="size-4" /> {name}
          </button>
        ))}
      </div>
      {tab === "photos" && <PhotoCapture doc={doc} update={update} onDone={onDone} />}
      {tab === "link" && <LinkCapture doc={doc} update={update} dayId={dayId} initialText={initialText} onDone={onDone} />}
      {tab === "note" && <NoteCapture doc={doc} update={update} dayId={dayId} onDone={onDone} />}
    </Sheet>
  );
}

function DaySelect({ doc, value, onChange, id }: { doc: TripDoc; value: string; onChange: (v: string) => void; id: string }) {
  return (
    <select id={id} className={field} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Inbox (sort it later)</option>
      {doc.days.map((d, i) => <option key={d.id} value={d.id}>Day {String(i + 1).padStart(2, "0")} · {shortDate(d.date)}</option>)}
    </select>
  );
}

function PhotoCapture({ doc, update, onDone }: { doc: TripDoc; update: (fn: (d: TripDoc) => void) => void; onDone: (m: string) => void }) {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function handle(files: File[]) {
    if (!files.length) return;
    requestPersist();
    setProgress({ done: 0, total: files.length });
    const added: Media[] = [];
    for (const f of files) {
      try {
        added.push(await importPhoto(f, doc));
      } catch {
        /* skip files the browser can't read */
      }
      setProgress({ done: added.length, total: files.length });
    }
    update((d) => void d.media.push(...added));
    const undated = added.filter((m) => !m.date).length;
    const matched = added.filter((m) => m.itemId).length;
    const outside = added.filter((m) => m.date && !doc.days.some((d) => d.date === m.date)).length;
    const parts = [`${added.length} photo${added.length === 1 ? "" : "s"} added`];
    if (matched) parts.push(`${matched} matched to a plan by time`);
    if (undated) parts.push(`${undated} in the undated pile`);
    if (outside) parts.push(`${outside} dated outside the trip (in the undated tab)`);
    if (added.length < files.length) parts.push(`${files.length - added.length} couldn't be read`);
    setProgress(null);
    onDone(parts.join(", ") + ".");
  }

  return (
    <div className="text-center">
      <button
        type="button"
        disabled={!!progress}
        onClick={() => input.current?.click()}
        className="mx-auto flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-accent/40 bg-white px-6 py-10 text-accent transition hover:bg-accent/5 disabled:opacity-60"
      >
        {progress ? <SpinnerGapIcon className="size-8 animate-spin" /> : <CameraIcon className="size-8" />}
        <span className="font-medium">{progress ? `Reading ${progress.done} of ${progress.total}…` : "Choose photos from your camera roll"}</span>
        <span className="text-xs text-muted">Pick as many as you like. Each one lands on its day by the date inside the photo.</span>
      </button>
      <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { handle(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      <p className="mt-4 text-left text-xs leading-relaxed text-muted">
        Dates come from the photo itself, then the file name (like 20261208_202701.jpg). Photos with no date, like many sent through chat apps, go to the undated pile rather than today. A photo taken during a planned item, like a cruise, joins that item. Your photos stay on this device.
      </p>
    </div>
  );
}

function LinkCapture({ doc, update, dayId, initialText, onDone }: { doc: TripDoc; update: (fn: (d: TripDoc) => void) => void; dayId: string | null; initialText?: string; onDone: (m: string) => void }) {
  const [text, setText] = useState(initialText ?? "");
  const [preview, setPreview] = useState<(LinkPreview & { finalUrl?: string }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [day, setDay] = useState(dayId ?? "");
  const [type, setType] = useState<ItemType>("link");
  const url = findUrl(text);

  useEffect(() => {
    if (!url) {
      setPreview(null);
      return;
    }
    const kind = linkKind(url);
    const rest = text.replace(url, "").trim();
    if (rest && !note) setNote(rest);
    setType(kind === "maps" ? "place" : kind === "booking" ? "booking" : "link");
    const direct = kind === "maps" ? parseGoogleMaps(url) : null;
    if (direct?.name) setTitle((t) => t || direct.name!);
    let alive = true;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);
        const data = (await res.json()) as LinkPreview & { finalUrl?: string; error?: string };
        if (!alive) return;
        setPreview({ ...data, url });
        const maps = kind === "maps" ? parseGoogleMaps(data.finalUrl ?? url) : null;
        setTitle((cur) => cur || maps?.name || data.title || "");
      } catch {
        if (alive) setPreview({ url }); // offline: keep the raw link
      } finally {
        if (alive) setLoading(false);
      }
    }, 350);
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  function save() {
    if (!url) return;
    const kind = linkKind(url);
    const maps = kind === "maps" ? parseGoogleMaps(preview?.finalUrl ?? url) ?? parseGoogleMaps(url) : null;
    const now = nowIso();
    update((d) => {
      let placeId: string | undefined;
      if (maps || kind === "maps") {
        const name = maps?.name || title || "Saved place";
        const existing = d.places.find((p) => p.name.toLowerCase() === name.toLowerCase());
        if (existing) placeId = existing.id;
        else {
          placeId = uid();
          d.places.push({ id: placeId, name, lat: maps?.lat, lng: maps?.lng, googleMapsUrl: url, sourceUrl: url });
        }
      }
      const item: Item = {
        id: uid(),
        dayId: day || null,
        type,
        title: title.trim() || preview?.title || hostOf(url),
        hardTime: false,
        hardTimeChecked: false,
        status: "idea",
        placeId,
        note,
        link: { url, title: preview?.title, description: preview?.description, image: preview?.image, siteName: preview?.siteName },
        attachments: [],
        createdAt: now,
        updatedAt: now,
      };
      d.items.push(item);
    });
    onDone(maps ? "Saved the place from Google Maps." : day ? "Link saved to the day." : "Link saved to the inbox.");
  }

  return (
    <div className="space-y-4">
      <div>
        <label className={label} htmlFor="cap-paste">Paste a link</label>
        <textarea
          id="cap-paste"
          rows={3}
          autoFocus
          className={field}
          placeholder="An Instagram post, a TikTok, a Google Maps place, a booking page…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>
      {url && (
        <div className="flex gap-3 rounded-xl border border-ink/10 bg-white p-2">
          {preview?.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview.image} alt="" className="size-16 shrink-0 rounded-lg object-cover" referrerPolicy="no-referrer" />
          ) : (
            <span className="grid size-16 shrink-0 place-items-center rounded-lg bg-cream text-muted">{loading ? <SpinnerGapIcon className="size-5 animate-spin" /> : <LinkIcon className="size-5" />}</span>
          )}
          <span className="min-w-0 py-1 text-sm">
            <span className="block truncate font-medium">{preview?.title ?? (loading ? "Looking it up…" : "No preview; the link is kept as it is")}</span>
            <span className="block truncate text-xs text-muted">{hostOf(url)} · {linkKind(url) === "maps" ? "Google Maps place" : linkKind(url)}</span>
          </span>
        </div>
      )}
      <div>
        <label className={label} htmlFor="cap-title">Title</label>
        <input id="cap-title" className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is it?" />
      </div>
      <div>
        <label className={label} htmlFor="cap-note">Your note</label>
        <input id="cap-note" className={field} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why you saved it" />
      </div>
      <div>
        <label className={label} htmlFor="cap-day">Goes to</label>
        <DaySelect id="cap-day" doc={doc} value={day} onChange={setDay} />
      </div>
      <button type="button" disabled={!url} onClick={save} className="w-full rounded-full bg-accent py-3 font-medium text-cream shadow-lg shadow-accent/25 disabled:opacity-40">
        Save link
      </button>
    </div>
  );
}

function NoteCapture({ doc, update, dayId, onDone }: { doc: TripDoc; update: (fn: (d: TripDoc) => void) => void; dayId: string | null; onDone: (m: string) => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [day, setDay] = useState(dayId ?? "");
  const [time, setTime] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  });
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim() && !body.trim()) return;
        const now = nowIso();
        update((d) =>
          void d.items.push({
            id: uid(),
            dayId: day || null,
            type: "note",
            title: title.trim() || body.trim().split("\n")[0].slice(0, 60),
            start: day ? time || undefined : undefined,
            hardTime: false,
            hardTimeChecked: false,
            status: "done",
            note: body,
            attachments: [],
            createdAt: now,
            updatedAt: now,
          }),
        );
        onDone("Note saved.");
      }}
    >
      <div>
        <label className={label} htmlFor="n-title">What happened?</label>
        <input id="n-title" autoFocus className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Stayed for one more swim" />
      </div>
      <div>
        <label className={label} htmlFor="n-body">More (optional)</label>
        <textarea id="n-body" rows={3} className={field} value={body} onChange={(e) => setBody(e.target.value)} />
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div>
          <label className={label} htmlFor="n-day">Day</label>
          <DaySelect id="n-day" doc={doc} value={day} onChange={setDay} />
        </div>
        <div>
          <label className={label} htmlFor="n-time">Time</label>
          <input id="n-time" type="time" className={field} value={time} onChange={(e) => setTime(e.target.value)} disabled={!day} />
        </div>
      </div>
      <button type="submit" className="w-full rounded-full bg-accent py-3 font-medium text-cream shadow-lg shadow-accent/25">Save note</button>
    </form>
  );
}
