"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { capturePaste } from "../capture";
import { db } from "../db";
import { importPhotos } from "../media";
import { todayIn } from "../time";
import { btnGhost, btnPrimary, input, label } from "./bits";
import { go } from "./hooks";

const SHARED = "sojournal-shared";

type Pending = { keys: string[]; files: File[]; text: string };

async function readShared(): Promise<Pending> {
  const out: Pending = { keys: [], files: [], text: "" };
  const q = window.location.hash.split("?")[1];
  if (q) out.text = new URLSearchParams(q).get("text") ?? "";
  if (!("caches" in window)) return out;
  const cache = await caches.open(SHARED);
  const texts: string[] = out.text ? [out.text] : [];
  for (const req of await cache.keys()) {
    const res = await cache.match(req);
    if (!res) continue;
    out.keys.push(req.url);
    if (req.url.endsWith("/text")) texts.push(await res.text());
    else {
      const blob = await res.blob();
      const name = decodeURIComponent(res.headers.get("x-file-name") ?? "shared.jpg");
      const lm = Number(res.headers.get("x-last-modified")) || Date.now();
      out.files.push(new File([blob], name, { type: blob.type, lastModified: lm }));
    }
  }
  out.text = texts.join("\n");
  return out;
}

/** Android "Share to Sojournal" lands here. */
export default function ShareView() {
  const [pending, setPending] = useState<Pending | null>(null);
  const [tripId, setTripId] = useState("");
  const [busy, setBusy] = useState(false);
  const trips = useLiveQuery(async () => (await db().trips.toArray()).filter((t) => !t.deleted).sort((a, b) => b.startDate.localeCompare(a.startDate)));

  useEffect(() => {
    readShared().then(setPending);
  }, []);

  const current =
    trips?.find((t) => {
      const today = todayIn(t.timeZone);
      return t.startDate <= today && today <= t.endDate;
    }) ?? trips?.[0];
  const chosen = tripId || current?.id || "";

  async function clear() {
    if ("caches" in window && pending) {
      const cache = await caches.open(SHARED);
      await Promise.all(pending.keys.map((k) => cache.delete(k)));
    }
  }

  async function add() {
    const trip = trips?.find((t) => t.id === chosen);
    if (!trip || !pending) return;
    setBusy(true);
    try {
      if (pending.files.length) await importPhotos(trip, pending.files);
      if (pending.text.trim()) await capturePaste(trip.id, null, pending.text);
      await clear();
      go(`t/${trip.id}/${pending.text.trim() && !pending.files.length ? "inbox" : ""}`, true);
    } finally {
      setBusy(false);
    }
  }

  if (!pending || !trips) return null;
  const empty = !pending.files.length && !pending.text.trim();

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-5 px-5 pt-8">
      <h1 className="font-serif text-3xl">Add to a trip</h1>
      {empty ? (
        <p className="text-muted">Nothing came through with that share.</p>
      ) : (
        <div className="rounded-2xl border border-ink/10 bg-white/70 p-4 text-sm">
          {pending.files.length > 0 && <p>{pending.files.length} photo{pending.files.length > 1 ? "s" : ""}</p>}
          {pending.text && <p className="mt-1 break-words text-muted">{pending.text}</p>}
        </div>
      )}
      {trips.length === 0 ? (
        <p className="text-muted">Start a trip first, then share again.</p>
      ) : (
        !empty && (
          <div>
            <label className={label} htmlFor="sharetrip">Trip</label>
            <select id="sharetrip" className={input} value={chosen} onChange={(e) => setTripId(e.target.value)}>
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        )
      )}
      <div className="flex gap-3">
        <button
          className={btnGhost}
          onClick={async () => {
            await clear();
            go("", true);
          }}
        >
          Cancel
        </button>
        {!empty && trips.length > 0 && (
          <button className={`${btnPrimary} flex-1`} onClick={add} disabled={busy}>
            {busy ? "Adding…" : "Add"}
          </button>
        )}
      </div>
    </main>
  );
}
