"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { download, exportJson } from "../export";
import { askForPersistentStorage } from "../trip";
import { nudgeIsOn, nudgeSupported, turnNudgeOff, turnNudgeOn } from "../nudge";
import AccountSection from "./AccountSection";
import { btnGhost } from "./bits";
import { go } from "./hooks";
import { setCalmMotion, useCalmMotion } from "./AppNav";
import { isTestCopy, loadSampleTrips, removeSampleTrips, sampleTripIds } from "../sample";

function mb(n?: number) {
  return n == null ? "?" : n > 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.round(n / 1e6)} MB`;
}

export default function AppSettings() {
  const [est, setEst] = useState<{ usage?: number; quota?: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  useEffect(() => {
    navigator.storage?.estimate?.().then(setEst).catch(() => setEst(null));
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-6 px-5 pb-32 pt-6">
      <button className="flex min-h-12 items-center gap-2 text-sm text-muted" onClick={() => go("")}>
        <ArrowLeft size={16} /> Home
      </button>
      <h1 className="font-serif text-3xl">Settings</h1>

      <button
        onClick={() => go("docs")}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-card/70 p-4 text-left"
      >
        <span>
          <span className="block font-medium">My documents</span>
          <span className="block text-sm text-muted">Passport, ID, insurance. Phone only.</span>
        </span>
        <span aria-hidden className="text-muted">›</span>
      </button>

      <AccountSection />

      <NearbyNudge />

      <CalmMotion />

      {isTestCopy() && <SampleTrips />}

      <section className="space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4">
        <p className="font-medium">Storage</p>
        <p className="text-sm text-muted">
          {mb(est?.usage)} of {mb(est?.quota)} used
        </p>
        <p className="text-sm">
          {persisted
            ? "Kept safe on this phone."
            : "May be cleared if space runs low."}
        </p>
        {!persisted && (
          <button className={btnGhost} onClick={async () => setPersisted(await askForPersistentStorage())}>
            Keep my data
          </button>
        )}
      </section>

      <section className="space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4">
        <p className="font-medium">Backup file</p>
        <p className="text-sm text-muted">Notes, plans and reviews. No photos.</p>
        <button className={btnGhost} onClick={async () => download(await exportJson(), "sojournal-backup.json")}>
          Download
        </button>
      </section>
    </main>
  );
}

function NearbyNudge() {
  const [on, setOn] = useState<boolean | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    nudgeIsOn().then(setOn);
  }, []);
  if (on === null) return null;
  return (
    <section className="space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4">
      <p className="font-medium">Nearby alerts</p>
      <p className="text-sm text-muted">
        A heads-up when a save is a short walk away. Your location stays on this phone.
      </p>
      {!nudgeSupported() ? (
        <p className="text-sm">Not available in this browser.</p>
      ) : (
        <button
          className={btnGhost}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMsg("");
            if (on) {
              await turnNudgeOff();
              setOn(false);
            } else {
              const why = await turnNudgeOn();
              if (why) setMsg(why);
              else setOn(true);
            }
            setBusy(false);
          }}
        >
          {on ? "Turn off" : "Turn on"}
        </button>
      )}
      {on && <p className="text-sm">On</p>}
      {msg && <p className="text-sm">{msg}</p>}
    </section>
  );
}

function CalmMotion() {
  const calm = useCalmMotion();
  return (
    <section className="space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4">
      <label className="flex min-h-12 items-center justify-between gap-4">
        <span>
          <span className="block font-medium">Calm motion</span>
          <span className="block text-sm text-muted">Less movement on screen.</span>
        </span>
        <input type="checkbox" className="h-6 w-6 shrink-0 accent-[var(--ink)]" checked={calm} onChange={(e) => setCalmMotion(e.target.checked)} />
      </label>
    </section>
  );
}

/** Test copy only: fill this phone with sample trips, or take them off again. Never backed up. */
function SampleTrips() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [count, setCount] = useState(() => sampleTripIds().size);
  return (
    <section className="space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4">
      <p className="font-medium">Sample trips</p>
      <p className="text-sm text-muted">
        4 bucket lists and 2 trips to try things out. Test copy only.
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          className={btnGhost}
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setMsg("Adding sample trips…");
            try {
              const n = await loadSampleTrips();
              setCount(sampleTripIds().size);
              setMsg(`Added ${n} sample trips.`);
            } catch (e) {
              setMsg(`Couldn't add them: ${(e as Error).message}`);
            } finally {
              setBusy(false);
            }
          }}
        >
          Load sample trips
        </button>
        {count > 0 && (
          <button
            className={btnGhost}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const n = await removeSampleTrips();
              setCount(0);
              setMsg(`Removed ${n} sample trips.`);
              setBusy(false);
            }}
          >
            Remove sample trips
          </button>
        )}
      </div>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </section>
  );
}
