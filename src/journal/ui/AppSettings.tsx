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
      <button className="flex items-center gap-2 text-sm text-muted" onClick={() => go("")}>
        <ArrowLeft size={16} /> Home
      </button>
      <h1 className="font-serif text-3xl">Profile and settings</h1>

      <AccountSection />

      <NearbyNudge />

      <CalmMotion />

      {isTestCopy() && <SampleTrips />}

      <section className="space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4">
        <p className="font-medium">Storage on this phone</p>
        <p className="text-sm text-muted">
          Using {mb(est?.usage)} of about {mb(est?.quota)}.
        </p>
        <p className="text-sm">
          {persisted
            ? "The browser has agreed to keep your trips even when space runs low."
            : "The browser may clear trip data if the phone runs low on space. Adding the app to your home screen helps."}
        </p>
        {!persisted && (
          <button className={btnGhost} onClick={async () => setPersisted(await askForPersistentStorage())}>
            Ask the browser to keep my data
          </button>
        )}
      </section>

      <section className="space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4">
        <p className="font-medium">A copy you keep</p>
        <p className="text-sm text-muted">Download your notes, plans and reviews as a file (not the photo files), whether or not you sign in.</p>
        <button className={btnGhost} onClick={async () => download(await exportJson(), "sojournal-backup.json")}>
          Download all trips as a file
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
      <p className="font-medium">Nudge me near saved places</p>
      <p className="text-sm text-muted">
        When you&apos;re within a few minutes&apos; walk of something you saved, Sojournal asks if you want to go. It needs your location and
        notifications. Your location is only checked while the app is open, stays on this phone and is never saved or sent.
      </p>
      {!nudgeSupported() ? (
        <p className="text-sm">This browser can&apos;t do this.</p>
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
      {on && <p className="text-sm">On. You can turn it off any time.</p>}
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
          <span className="block text-sm text-muted">Tones down the sliding cards and the rising tab circle. Your phone&apos;s reduce-motion setting is always followed too.</span>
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
      <p className="font-medium">Sample trips (test copy only)</p>
      <p className="text-sm text-muted">
        Adds 4 bucket lists and 2 past trips with photos, categories, saved places, a budget and journal entries. They stay on this phone and never back up.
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
