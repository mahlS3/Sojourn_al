"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { Lock, Paperclip, X } from "lucide-react";
import { useRef, useState } from "react";
import { db, patch, remove, save } from "../db";
import { importPhotos } from "../media";
import type { Trip } from "../types";
import { Thumb } from "./bits";
import { useBlobUrl } from "./hooks";

/** One note per trip for the things you need fast: phrases, numbers, the hotel address, passport scans. */
export default function PinnedNoteView({ trip }: { trip: Trip }) {
  const note = useLiveQuery(async () => {
    const n = await db().pinnedNotes.get(trip.id);
    return n && !n.deleted ? n : null;
  }, [trip.id]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (note === undefined) return null;

  async function ensure() {
    if (note) return note;
    return save("pinnedNotes", { id: trip.id, tripId: trip.id, body: "", attachmentIds: [] });
  }

  async function attach(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      const n = await ensure();
      const s = await importPhotos(trip, Array.from(files), { kind: "scan", deviceOnly: true });
      await patch("pinnedNotes", n.id, { attachmentIds: [...new Set([...n.attachmentIds, ...s.mediaIds])] });
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-3xl">Pinned note</h1>
        <p className="text-sm text-muted">Food phrases, emergency numbers, the hotel address. It works with no signal.</p>
      </div>
      <textarea
        className="min-h-[50vh] w-full rounded-2xl border border-ink/15 bg-[#fbf8f1] p-4 font-mono text-[15px] leading-relaxed outline-none focus:border-accent"
        defaultValue={note?.body ?? ""}
        key={note?.id ?? "new"}
        onBlur={async (e) => {
          const n = await ensure();
          if (e.target.value !== n.body) await patch("pinnedNotes", n.id, { body: e.target.value });
        }}
        placeholder={"Hotel: …\nNo fish sauce: mai sai nam pla\nTourist police: 1155"}
      />

      <section className="rounded-2xl border border-ink/10 bg-white/60 p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 font-medium">
            <Lock size={16} /> Kept on this phone only
          </p>
          <button className="inline-flex items-center gap-1 text-sm text-accent" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Paperclip size={16} /> {busy ? "Adding…" : "Attach"}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => attach(e.target.files)} />
        </div>
        <p className="mt-1 text-xs text-muted">For passport and visa scans. These never upload, even once backup is on.</p>
        {!!note?.attachmentIds.length && (
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {note.attachmentIds.map((id) => (
              <div key={id} className="relative">
                <button className="block w-full" onClick={() => setOpen(id)} aria-label="Open attachment">
                  <Thumb mediaId={id} className="aspect-square w-full rounded-md" />
                </button>
                <button
                  aria-label="Remove attachment"
                  className="absolute right-1 top-1 rounded-full bg-black/40 p-1 text-white"
                  onClick={async () => {
                    if (!confirm("Remove this attachment?")) return;
                    await patch("pinnedNotes", note.id, { attachmentIds: note.attachmentIds.filter((x) => x !== id) });
                    await remove("media", id);
                  }}
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
      {open && <Viewer mediaId={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Viewer({ mediaId, onClose }: { mediaId: string; onClose: () => void }) {
  const url = useBlobUrl(mediaId, "preview");
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/90 p-4" onClick={onClose}>
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="max-h-full max-w-full object-contain" />
      )}
    </div>
  );
}
