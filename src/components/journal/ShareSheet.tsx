"use client";

import { DownloadSimpleIcon, ShareNetworkIcon, SpinnerGapIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { drawDayCard, shareFile } from "@/lib/journal/shareCard";
import type { TripDoc } from "@/lib/journal/types";
import { Sheet } from "./ui";

/** Draws the Story card first, so the Share tap itself opens the share sheet straight away. */
export default function ShareSheet({ doc, dayId, onClose }: { doc: TripDoc; dayId: string | null; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!dayId) return;
    let alive = true;
    let made: string | null = null;
    setFile(null);
    setUrl(null);
    setMsg("");
    drawDayCard(doc, dayId)
      .then((f) => {
        if (!alive) return;
        made = URL.createObjectURL(f);
        setFile(f);
        setUrl(made);
      })
      .catch(() => alive && setMsg("The card couldn't be drawn in this browser."));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
    // Draw once per opening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayId]);

  if (!dayId) return null;
  const canShare = typeof navigator !== "undefined" && !!file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

  return (
    <Sheet open onClose={onClose} title="Share this day">
      <div className="mx-auto w-full max-w-[270px]">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="Story card for this day" className="aspect-[9/16] w-full rounded-xl shadow-xl ring-1 ring-ink/10" />
        ) : (
          <div className="grid aspect-[9/16] w-full place-items-center rounded-xl bg-cream text-muted">{msg || <SpinnerGapIcon className="size-8 animate-spin" />}</div>
        )}
      </div>
      <div className="mt-5 flex gap-2">
        <button
          disabled={!file}
          onClick={async () => {
            if (!file) return;
            const r = await shareFile(file, `${doc.trip.title}`);
            setMsg(r === "shared" ? "Shared." : r === "downloaded" ? "Saved the image. Post it from your photos." : "");
          }}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-accent py-3 font-medium text-cream shadow-lg shadow-accent/25 disabled:opacity-40"
        >
          {canShare ? <ShareNetworkIcon weight="bold" /> : <DownloadSimpleIcon weight="bold" />} {canShare ? "Share" : "Save image"}
        </button>
      </div>
      {msg && file && <p className="mt-2 text-center text-sm text-muted">{msg}</p>}
      <p className="mt-3 text-center text-xs text-muted">1080 × 1920, ready for an Instagram or WhatsApp Story.</p>
    </Sheet>
  );
}
