"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ClipboardPaste } from "lucide-react";
import { useEffect, useState } from "react";
import { holdSharedPdf, isPdf } from "../pdf-text";
import { capturePaste, fetchPreview } from "../capture";
import { db } from "../db";
import { findUrls, linkKind } from "../links";
import { importPhotos } from "../media";
import { todayIn } from "../time";
import { createTrip, guessTimeZone, isBucketList } from "../trip";
import type { LinkPreview } from "../types";
import { btnGhost, btnPrimary, input, label } from "./bits";
import { go } from "./hooks";
import { SaveSheet } from "./kit/SaveSheet";

const KIND_NAME = { instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", google_maps: "Google Maps", web: "Link" } as const;

/** A card for the shared link: the post's own picture and title when the site gives them, else the plain link. */
function LinkCard({ url }: { url: string }) {
  const [p, setP] = useState<(LinkPreview & { failed?: boolean }) | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    fetchPreview(url).then((r) => live && setP(r));
    return () => {
      live = false;
    };
  }, [url]);
  const kind = KIND_NAME[linkKind(url)];
  const ok = p && !p.failed;
  return (
    <div className="flex gap-3 rounded-2xl border border-ink/10 bg-card p-3">
      {ok && p.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.image} alt="" referrerPolicy="no-referrer" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-cream/60 text-xs font-semibold text-muted">{kind}</div>
      )}
      <div className="min-w-0 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{ok && p.siteName ? p.siteName : kind}</p>
        <p className="line-clamp-2 font-medium">{p === undefined ? "Loading the preview…" : ok && p.title ? p.title : "Saved as a link"}</p>
        {ok && p.description && <p className="line-clamp-2 text-muted">{p.description}</p>}
        <p className="mt-1 truncate text-xs text-muted">{url}</p>
      </div>
    </div>
  );
}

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

/** Android "Share to Sojournal" lands here, and so does "Paste a link" on the trips page. */
export default function ShareView() {
  const [pending, setPending] = useState<Pending | null>(null);
  const [tripId, setTripId] = useState("");
  const [busy, setBusy] = useState(false);
  const [typed, setTyped] = useState("");
  const [newName, setNewName] = useState("");
  const trips = useLiveQuery(async () =>
    (await db().trips.toArray())
      .filter((t) => !t.deleted)
      .sort((a, b) => b.startDate.localeCompare(a.startDate) || b.createdAt - a.createdAt),
  );

  useEffect(() => {
    readShared().then((p) => {
      setPending(p);
      // A shared link is in the drawer's box now, so let it go from the share cache straight away.
      if (!p.files.length && "caches" in window)
        void caches.open(SHARED).then((c) => Promise.all(p.keys.map((k) => c.delete(k))));
    });
  }, []);

  const current =
    trips?.find((t) => {
      if (isBucketList(t)) return false;
      const today = todayIn(t.timeZone);
      return t.startDate <= today && today <= t.endDate;
    }) ?? trips?.[0];
  const chosen = tripId || current?.id || "";
  const text = [pending?.text ?? "", typed].filter((x) => x.trim()).join("\n");
  const urls = findUrls(text);

  async function clear() {
    if ("caches" in window && pending) {
      const cache = await caches.open(SHARED);
      await Promise.all(pending.keys.map((k) => cache.delete(k)));
    }
  }

  async function add() {
    if (!pending) return;
    setBusy(true);
    try {
      let trip = chosen === "new" ? null : trips?.find((t) => t.id === chosen);
      if (chosen === "new") {
        if (!newName.trim()) return;
        const here = guessTimeZone();
        trip = await createTrip({ title: newName, startDate: "", endDate: "", timeZone: here, homeTimeZone: here });
      }
      if (!trip) return;
      // A booking PDF goes to the trip's documents to be read; pictures go to the journal.
      const pdf = pending.files.find(isPdf);
      const pictures = pending.files.filter((f) => !isPdf(f));
      if (pictures.length) await importPhotos(trip, pictures);
      if (text.trim() && !pdf) await capturePaste(trip.id, null, text);
      await clear();
      if (pdf) {
        holdSharedPdf(pdf);
        go(`t/${trip.id}/bookings`, true);
        return;
      }
      const bucket = isBucketList(trip);
      const where = bucket ? (text.trim() ? "plan" : "saves") : text.trim() && !pending.files.length ? "inbox" : "";
      go(`t/${trip.id}/${where}`, true);
    } finally {
      setBusy(false);
    }
  }

  async function pasteFromClipboard() {
    try {
      const t = await navigator.clipboard.readText();
      if (t) setTyped((prev) => (prev ? prev + "\n" : "") + t);
    } catch {
      /* permission denied: the user can paste by hand */
    }
  }

  if (!pending || !trips) return null;
  // A shared link (or "Paste a link"): straight into the Save drawer, link filled in
  // (Mahlet, 23 Dec). Shared photos keep the screen below.
  if (!pending.files.length)
    return (
      <main className="min-h-dvh" style={{ background: "var(--sj-trips-bg)" }}>
        <SaveSheet
          open
          initialText={pending.text}
          onClose={() => {
            void clear();
            go("trips", true);
          }}
        />
      </main>
    );
  const sharedSomething = pending.files.length > 0 || !!pending.text.trim();
  const empty = !pending.files.length && !text.trim();

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-5 px-5 pt-8">
      <h1 className="font-serif text-3xl">Add to a trip</h1>
      {!sharedSomething && (
        <div className="space-y-2">
          <label className={label} htmlFor="pastebox">Paste a link</label>
          <textarea
            id="pastebox"
            className={`${input} min-h-24`}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Copy the link from Instagram, TikTok or anywhere, then paste it here"
          />
          <button type="button" className={btnGhost} onClick={pasteFromClipboard}>
            <ClipboardPaste size={16} /> Paste
          </button>
        </div>
      )}
      {(urls.length > 0 || pending.files.length > 0) && (
        <div className="space-y-2">
          {urls.map((u) => (
            <LinkCard key={u} url={u} />
          ))}
          {pending.files.length > 0 && (
            <p className="rounded-2xl border border-ink/10 bg-card p-3 text-sm">
              {pending.files.some(isPdf)
                ? `${pending.files.find(isPdf)!.name}: the booking will be read so you can check it`
                : `${pending.files.length} picture${pending.files.length > 1 ? "s" : ""}`}
            </p>
          )}
        </div>
      )}
      {sharedSomething && !urls.length && pending.text.trim() && (
        <p className="rounded-2xl border border-ink/10 bg-card p-3 text-sm break-words text-muted">{pending.text}</p>
      )}
      {!empty && (
        <div className="space-y-2">
          <span className={label}>Which trip?</span>
          <ul className="space-y-2" role="radiogroup" aria-label="Which trip?">
            {[...trips.filter(isBucketList), ...trips.filter((t) => !isBucketList(t))].map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={chosen === t.id}
                  onClick={() => setTripId(t.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left ${chosen === t.id ? "border-ink bg-card" : "border-ink/15 bg-card hover:bg-cream/40"}`}
                >
                  <span className="font-medium">{t.title}</span>
                  <span className="text-xs text-muted">{isBucketList(t) ? "Bucket list" : "Trip"}</span>
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                role="radio"
                aria-checked={chosen === "new"}
                onClick={() => setTripId("new")}
                className={`w-full rounded-xl border border-dashed px-4 py-3 text-left ${chosen === "new" ? "border-ink bg-card" : "border-ink/20 hover:bg-cream/40"}`}
              >
                <span className="font-medium">New bucket list</span>
              </button>
              {chosen === "new" && (
                <input
                  className={`${input} mt-2`}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Where? e.g. Lisbon"
                  aria-label="Name of the new bucket list"
                  autoFocus
                />
              )}
            </li>
          </ul>
        </div>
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
        {!empty && (
          <button className={`${btnPrimary} flex-1`} onClick={add} disabled={busy || !chosen || (chosen === "new" && !newName.trim())}>
            {busy ? "Adding…" : pending.files.some(isPdf) ? "Read the booking" : "Add"}
          </button>
        )}
      </div>
    </main>
  );
}
