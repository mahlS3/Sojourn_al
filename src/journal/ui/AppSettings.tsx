"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { download, exportJson } from "../export";
import { askForPersistentStorage } from "../trip";
import { btnGhost } from "./bits";
import { go } from "./hooks";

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
    <main className="mx-auto min-h-dvh max-w-md space-y-6 px-5 pb-20 pt-6">
      <button className="flex items-center gap-2 text-sm text-muted" onClick={() => go("")}>
        <ArrowLeft size={16} /> Trips
      </button>
      <h1 className="font-serif text-3xl">Settings</h1>

      <section className="space-y-2 rounded-2xl border border-ink/10 bg-white/60 p-4">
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

      <section className="space-y-2 rounded-2xl border border-ink/10 bg-white/60 p-4">
        <p className="font-medium">Backup</p>
        <p className="text-sm text-muted">
          Everything lives on this phone for now. Online backup and sign-in come next. Until then, you can download a copy of your notes,
          plans and reviews (not the photo files).
        </p>
        <button className={btnGhost} onClick={async () => download(await exportJson(), "sojournal-backup.json")}>
          Download all trips as a file
        </button>
      </section>
    </main>
  );
}
