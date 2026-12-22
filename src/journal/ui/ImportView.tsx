"use client";
/**
 * Import saved posts: Instagram's "Download your information" or TikTok's
 * "Download your data". The file is read on the phone; each collection can go
 * into a new bucket list or one you already have.
 */
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, FileDown } from "lucide-react";
import { useState } from "react";
import { importLinks } from "../capture";
import { COUNTRIES } from "../countries";
import { db, patch } from "../db";
import { readExportFiles, readImportFile, type ImportGroup } from "../import-saves";
import { startTrip } from "../trails";
import { createTrip, isBucketList } from "../trip";
import { btnGhost, btnPrimary, input, label } from "./bits";
import { go } from "./hooks";

const NEW = "__new__";

function countryInName(name: string) {
  const n = name.toLowerCase();
  return COUNTRIES.find((c) => new RegExp(`\\b${c.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(n)) ?? null;
}

export default function ImportView() {
  const trips = useLiveQuery(async () => (await db().trips.toArray()).filter((t) => !t.deleted), []);
  const [groups, setGroups] = useState<ImportGroup[] | null>(null);
  const [pick, setPick] = useState<Record<string, { on: boolean; to: string }>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [made, setMade] = useState<{ id: string; title: string; n: number }[] | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setMsg(null);
    setGroups(null);
    setMade(null);
    if (file.size > 400_000_000) {
      setMsg("That file is too big to open on a phone. Ask for the download again with only “Saved” ticked, or with media quality set to low.");
      return;
    }
    setReading(true);
    try {
      const found = readExportFiles(await readImportFile(file));
      if (!found.length) {
        setMsg("I couldn't find any saved posts in that file. Instagram keeps them under Saved, and TikTok under Favorites.");
      } else {
        setGroups(found);
        setPick(Object.fromEntries(found.map((g) => [g.key, { on: true, to: NEW }])));
      }
    } catch {
      setMsg("That file didn't open. Pick the .zip you downloaded, or a file from inside it.");
    }
    setReading(false);
  }

  async function run() {
    if (!groups) return;
    const chosen = groups.filter((g) => pick[g.key]?.on);
    const out: { id: string; title: string; n: number }[] = [];
    let total = 0;
    let done = 0;
    for (const g of chosen) {
      let tripId = pick[g.key].to;
      let title = trips?.find((t) => t.id === tripId)?.title ?? g.name;
      if (tripId === NEW) {
        const c = countryInName(g.name);
        const trip = c
          ? await startTrip({ countryCode: c.code, place: "" })
          : await createTrip({ title: g.name, startDate: "", endDate: "", timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
        if (c) await patch("trips", trip.id, { title: g.name });
        tripId = trip.id;
        title = g.name;
      }
      const before = total;
      const n = await importLinks(
        tripId,
        g.links.map((l) => ({ ...l, source: g.source })),
        (d) => {
          done = before + d;
          setProgress({ done, total });
        },
      );
      total += n;
      setProgress({ done, total });
      out.push({ id: tripId, title, n });
    }
    setMade(out);
    setGroups(null);
  }

  const buckets = (trips ?? []).filter(isBucketList);
  const others = (trips ?? []).filter((t) => !isBucketList(t));
  const count = groups?.filter((g) => pick[g.key]?.on).reduce((n, g) => n + g.links.length, 0) ?? 0;

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-5 px-5 pb-24 pt-6">
      <button className="flex items-center gap-2 text-sm text-muted" onClick={() => go("trips")}>
        <ArrowLeft size={16} /> Trips
      </button>
      <h1 className="font-serif text-3xl">Import saved posts</h1>

      {!groups && !made && (
        <>
          <p className="text-sm leading-relaxed text-ink/80">
            Instagram and TikTok don&apos;t let other apps read your saves, but they will send you a copy. Download it, then pick it here. It&apos;s read on your phone.
          </p>
          <section className="space-y-1 text-sm">
            <h2 className="font-medium">From Instagram</h2>
            <p className="text-ink/80">
              Settings, then Accounts Centre, then Your information and permissions, then Download your information. Choose “Some of your information”, tick Saved, and pick JSON with low media quality. Instagram emails you when it&apos;s ready.
            </p>
          </section>
          <section className="space-y-1 text-sm">
            <h2 className="font-medium">From TikTok</h2>
            <p className="text-ink/80">Settings and privacy, then Account, then Download your data. Pick JSON. It can take a few days.</p>
          </section>
          <label className={`${btnPrimary} w-full cursor-pointer`}>
            <FileDown size={16} /> {reading ? "Reading…" : "Pick the download"}
            <input type="file" className="sr-only" accept=".zip,.json,.html,.htm,.txt,application/zip,application/json,text/html,text/plain" onChange={(e) => onFile(e.target.files?.[0])} disabled={reading} />
          </label>
          {msg && <p className="text-sm">{msg}</p>}
        </>
      )}

      {groups && (
        <>
          <p className="text-sm text-ink/80">Pick which to bring in, and where each one goes.</p>
          <ul className="space-y-3">
            {groups.map((g) => (
              <li key={g.key} className="rounded-2xl border border-ink/10 bg-card/70 p-3">
                <label className="flex items-center gap-3">
                  <input type="checkbox" checked={pick[g.key]?.on ?? false} onChange={(e) => setPick({ ...pick, [g.key]: { ...pick[g.key], on: e.target.checked } })} />
                  <span className="flex-1">
                    <span className="block font-medium">{g.name}</span>
                    <span className="text-xs text-muted">
                      {g.links.length} {g.source === "instagram" ? "Instagram" : "TikTok"} {g.links.length === 1 ? "save" : "saves"}
                    </span>
                  </span>
                </label>
                {pick[g.key]?.on && (
                  <div className="mt-2">
                    <label className={label} htmlFor={`to-${g.key}`}>Put them in</label>
                    <select id={`to-${g.key}`} className={input} value={pick[g.key].to} onChange={(e) => setPick({ ...pick, [g.key]: { ...pick[g.key], to: e.target.value } })}>
                      <option value={NEW}>A new bucket list called {g.name}</option>
                      {buckets.length > 0 && (
                        <optgroup label="Bucket lists">
                          {buckets.map((t) => (
                            <option key={t.id} value={t.id}>{t.title}</option>
                          ))}
                        </optgroup>
                      )}
                      {others.length > 0 && (
                        <optgroup label="Trips">
                          {others.map((t) => (
                            <option key={t.id} value={t.id}>{t.title}</option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </div>
                )}
              </li>
            ))}
          </ul>
          <button className={`${btnPrimary} w-full`} disabled={!count} onClick={run}>
            Add {count} {count === 1 ? "save" : "saves"}
          </button>
          <button className={`${btnGhost} w-full`} onClick={() => setGroups(null)}>Pick another file</button>
        </>
      )}

      {made && (
        <>
          <p className="text-sm">
            {made.reduce((n, m) => n + m.n, 0)} saves added. Titles, pictures and places fill in a couple at a time
            {progress && progress.total > 0 ? ` (${progress.done} of ${progress.total} so far)` : ""}. Keep the app open to let them finish.
          </p>
          <ul className="space-y-2">
            {made.map((m) => (
              <li key={m.id}>
                <button className={`${btnGhost} w-full justify-between`} onClick={() => go(`t/${m.id}`)}>
                  <span>{m.title}</span>
                  <span className="text-xs text-muted">{m.n} new</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">Saves already in a list weren&apos;t added twice. Each one is tagged “imported”.</p>
        </>
      )}
    </main>
  );
}
