"use client";

import { ClipboardPaste, ImagePlus, Link2, PenLine } from "lucide-react";
import { useRef, useState } from "react";
import { capturePaste } from "../capture";
import { importPhotos, type ImportSummary } from "../media";
import { addItem, isBucketList } from "../trip";
import type { Day, Trip } from "../types";
import { Sheet, btnGhost, btnPrimary, input } from "./bits";

type Mode = "menu" | "paste" | "note" | "photos-done";

export default function CaptureSheet({
  open,
  onClose,
  trip,
  day,
}: {
  open: boolean;
  onClose: () => void;
  trip: Trip;
  day: Day | null;
}) {
  const [mode, setMode] = useState<Mode>("menu");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportSummary | null>(null);
  const [homeClock, setHomeClock] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const bucket = isBucketList(trip);

  function close() {
    setMode("menu");
    setText("");
    setSummary(null);
    setBusy(null);
    onClose();
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(`Reading 0 of ${files.length}…`);
    try {
      const s = await importPhotos(trip, Array.from(files), {
        cameraClock: homeClock ? "home" : "trip",
        onProgress: (d, t) => setBusy(`Reading ${d} of ${t}…`),
      });
      setSummary(s);
      setMode("photos-done");
    } finally {
      setBusy(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function pasteFromClipboard() {
    try {
      const t = await navigator.clipboard.readText();
      if (t) setText((prev) => (prev ? prev + "\n" : "") + t);
    } catch {
      /* permission denied: the user can paste by hand */
    }
  }

  async function savePaste(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await capturePaste(trip.id, mode === "note" ? day?.id ?? null : null, text);
    close();
  }

  async function saveNote(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    await addItem(trip.id, day?.id ?? null, {
      title: t.split("\n")[0].slice(0, 120),
      note: t.includes("\n") || t.length > 120 ? t : "",
      type: "note",
      status: day ? "done" : "idea",
    });
    close();
  }

  return (
    <Sheet open={open} onClose={close} title={mode === "paste" ? "Paste a link" : mode === "note" ? "Quick note" : "Add to the trip"}>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />

      {mode === "menu" && (
        <div className="space-y-3">
          <button className={`${btnPrimary} w-full py-4 text-base`} onClick={() => fileRef.current?.click()} disabled={!!busy}>
            <ImagePlus size={20} /> {busy ?? (bucket ? "Screenshots and pictures" : "Photos from your camera roll")}
          </button>
          {!bucket && (
            <label className="flex items-center gap-2 px-1 text-sm text-muted">
              <input type="checkbox" checked={homeClock} onChange={(e) => setHomeClock(e.target.checked)} />
              My phone stayed on home time{trip.homeTimeZone ? ` (${trip.homeTimeZone})` : ""}
            </label>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button className={`${btnGhost} py-4`} onClick={() => setMode("paste")}>
              <Link2 size={18} /> Paste a link
            </button>
            <button className={`${btnGhost} py-4`} onClick={() => setMode("note")}>
              <PenLine size={18} /> Quick note
            </button>
          </div>
          <p className="px-1 text-xs text-muted">
            {bucket
              ? "Pictures go to Saves. Links and notes go to the plan, where you can sort them."
              : `Photos are placed by the time they were taken. Links go to the inbox${day ? ", notes go on this day" : ""}.`}
          </p>
        </div>
      )}

      {mode === "paste" && (
        <form onSubmit={savePaste} className="space-y-3">
          <textarea
            className={`${input} min-h-32`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste an Instagram, TikTok or Google Maps link, and add a note if you like"
            autoFocus
          />
          <div className="flex gap-2">
            <button type="button" className={btnGhost} onClick={pasteFromClipboard}>
              <ClipboardPaste size={16} /> Paste
            </button>
            <button type="submit" className={`${btnPrimary} flex-1`}>
              {bucket ? "Save to the plan" : "Save to inbox"}
            </button>
          </div>
        </form>
      )}

      {mode === "note" && (
        <form onSubmit={saveNote} className="space-y-3">
          <textarea
            className={`${input} min-h-32`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={bucket ? "A place, a dish, something to do…" : "What just happened?"}
            autoFocus
          />
          <button type="submit" className={`${btnPrimary} w-full`}>
            Save note{day ? " to this day" : ""}
          </button>
        </form>
      )}

      {mode === "photos-done" && summary && (
        <div className="space-y-3">
          <p className="font-serif text-xl">
            {summary.added} photo{summary.added === 1 ? "" : "s"} added
          </p>
          <ul className="space-y-1 text-sm text-muted">
            {summary.matched > 0 && <li>{summary.matched} matched to a plan item by place or time</li>}
            {summary.undated > 0 && <li>{summary.undated} had no date and went to the undated pile</li>}
            {summary.duplicates > 0 && <li>{summary.duplicates} were already in the trip</li>}
            {summary.failed > 0 && <li>{summary.failed} couldn&apos;t be read</li>}
          </ul>
          <button className={`${btnPrimary} w-full`} onClick={close}>
            Done
          </button>
        </div>
      )}
    </Sheet>
  );
}
