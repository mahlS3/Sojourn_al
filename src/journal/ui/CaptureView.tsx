"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeftIcon, CameraIcon, ImagesIcon, MapPinIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { db } from "../db";
import { captureMessage, saveQuickCapture, type CaptureMode, type LatLng } from "../quick-capture";
import { isBucketList } from "../trip";
import type { Trip } from "../types";
import { pickCaptureTrip } from "../widgets";
import { go } from "./hooks";
import { EmptyState, LoadingState } from "./kit";
import { btnOlive } from "./kit/surface";
import { showToast } from "./kit/Toast";
import { placeName } from "./PlacesCarousel";

const GEO_KEY = "sj-capture-geo"; // "no" once location was refused, so we only ask once

type Geo = { state: "asking" } | { state: "ok"; at: LatLng } | { state: "off" };

/** The phone's location, asked for once. If it was refused, it isn't asked again unless tapped. */
function useWhere(): [Geo, () => void] {
  const [geo, setGeo] = useState<Geo>(() =>
    typeof navigator === "undefined" || !navigator.geolocation || localStorage.getItem(GEO_KEY) === "no" ? { state: "off" } : { state: "asking" },
  );
  const ask = () => {
    if (!navigator.geolocation) return;
    setGeo({ state: "asking" });
    navigator.geolocation.getCurrentPosition(
      (p) => {
        localStorage.removeItem(GEO_KEY);
        setGeo({ state: "ok", at: { lat: p.coords.latitude, lng: p.coords.longitude } });
      },
      (e) => {
        if (e.code === e.PERMISSION_DENIED) localStorage.setItem(GEO_KEY, "no");
        setGeo({ state: "off" });
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  };
  const askedRef = useRef(false);
  useEffect(() => {
    if (askedRef.current || geo.state !== "asking") return;
    askedRef.current = true;
    ask();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the screen opens
  }, []);
  return [geo, ask];
}

/**
 * Quick capture, opened from the app icon's shortcuts (mockup 26 Dec, frame 11). A note box, and
 * for a photo the phone's own camera (full resolution). Saves under today's day of the trip
 * happening now, with the local time and where it was taken.
 */
export default function CaptureView({ mode }: { mode: CaptureMode }) {
  const trips = useLiveQuery(async () => (await db().trips.toArray()).filter((t) => !t.deleted), []);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const auto = trips ? pickCaptureTrip(trips) : null;

  // "Open today": straight to today's day of the trip happening now.
  const target = !trips ? null : !auto ? "trips" : auto.happening ? `t/${auto.trip.id}/d/${auto.today}` : `t/${auto.trip.id}`;
  useEffect(() => {
    if (mode === "today" && target) go(target, true);
  }, [mode, target]);

  if (!trips || mode === "today") return <Page><LoadingState label="Opening" rows={2} /></Page>;
  if (!trips.length)
    return (
      <Page>
        <EmptyState
          icon={<CameraIcon size={24} weight="light" />}
          title="Start a trip first"
          body="Notes and photos save under a trip's day."
          action={
            <button className={btnOlive} onClick={() => go("trips/new")}>
              Start a trip
            </button>
          }
        />
      </Page>
    );
  const trip = trips.find((t) => t.id === pickedId) ?? auto!.trip;
  return <CaptureForm key={trip.id} mode={mode} trip={trip} trips={trips} happening={trip.id === auto?.trip.id && auto.happening} onPick={setPickedId} />;
}

function Page({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-[var(--sj-trips-bg)] px-5 pb-32 pt-6 text-[var(--sj-trips-fg)]">
      <div className="mx-auto max-w-md space-y-5">
        <button onClick={() => go("")} className="flex min-h-12 items-center">
          <span className="flex items-center gap-1 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.12)]">
            <ArrowLeftIcon size={13} weight="bold" aria-hidden /> Home
          </span>
        </button>
        {children}
      </div>
    </main>
  );
}

function CaptureForm({
  mode,
  trip,
  trips,
  happening,
  onPick,
}: {
  mode: "note" | "photo";
  trip: Trip;
  trips: Trip[];
  happening: boolean;
  onPick: (id: string) => void;
}) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [geo, askGeo] = useWhere();
  const cameraRef = useRef<HTMLInputElement>(null);
  const rollRef = useRef<HTMLInputElement>(null);
  const place = placeName(trip);
  const others = trips.filter((t) => t.id !== trip.id).sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 6);

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    setPhoto(f);
    setPreview(URL.createObjectURL(f));
  };

  const save = async () => {
    if (busy || (!text.trim() && !photo)) return;
    setBusy(true);
    setFailed(false);
    try {
      const r = await saveQuickCapture({ trip, text, photo, where: geo.state === "ok" ? geo.at : null });
      showToast(captureMessage(r, place));
      go(r.date ? `t/${trip.id}/d/${r.date}` : isBucketList(trip) ? `t/${trip.id}` : `t/${trip.id}/inbox`, true);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <Page>
      <div>
        <h1 className="font-serif text-4xl tracking-tight">{mode === "photo" ? "Photo with a note" : "Quick note"}</h1>
        <p className="mt-1 text-sm text-[var(--sj-trips-fg-soft)]">{happening ? `Saves to today in ${place}` : `Saves to ${place}`}</p>
      </div>

      {others.length > 0 && (
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="group" aria-label="Which trip">
          <span className="flex min-h-11 shrink-0 items-center rounded-full bg-[var(--sj-olive)] px-4 text-sm font-medium text-white" aria-current="true">
            {place}
          </span>
          {others.map((t) => (
            <button key={t.id} type="button" onClick={() => onPick(t.id)} className="min-h-11 shrink-0 rounded-full border border-[var(--sj-outline)] bg-white px-4 text-sm">
              {placeName(t)}
            </button>
          ))}
        </div>
      )}

      {mode === "photo" && (
        <div className="space-y-2">
          {/* capture="environment" opens the phone's own camera app, so photos come at full size. */}
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <input ref={rollRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="The photo you just took" className="max-h-[42dvh] w-full rounded-2xl object-cover shadow-[0_6px_18px_-12px_rgba(23,43,70,0.5)]" />
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => cameraRef.current?.click()} className={`${btnOlive} w-full`}>
              <CameraIcon size={18} aria-hidden /> {photo ? "Take again" : "Take a photo"}
            </button>
            <button type="button" onClick={() => rollRef.current?.click()} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[var(--sj-outline)] bg-white px-4 text-sm font-medium">
              <ImagesIcon size={18} aria-hidden /> From photos
            </button>
          </div>
        </div>
      )}

      <label className="block">
        <span className="sr-only">Note</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          autoFocus={mode === "note"}
          rows={mode === "photo" ? 3 : 6}
          placeholder={mode === "photo" ? "Add a line" : "What just happened?"}
          className="w-full rounded-2xl border border-[var(--sj-outline)] bg-white p-4 text-base outline-none focus:border-[var(--sj-olive)]"
        />
      </label>

      <p className="flex min-h-11 items-center gap-2 text-sm text-[var(--sj-trips-fg-soft)]">
        <MapPinIcon size={16} weight={geo.state === "ok" ? "fill" : "light"} className="text-[var(--sj-olive)]" aria-hidden />
        {geo.state === "ok" ? (
          "Pinned where you are"
        ) : geo.state === "asking" ? (
          "Finding where you are…"
        ) : (
          <>
            {mode === "photo" ? "The photo's own location is used if it has one." : "No location."}{" "}
            <button type="button" onClick={askGeo} className="min-h-11 font-medium text-[var(--sj-olive)] underline underline-offset-4">
              Pin where I am
            </button>
          </>
        )}
      </p>

      <button type="button" onClick={save} disabled={busy || (!text.trim() && !photo)} className={`${btnOlive} w-full disabled:opacity-50`}>
        {busy ? "Saving…" : happening ? "Save under today" : `Save to ${place}`}
      </button>
      {failed && <p className="text-sm text-[#9B2C2C]">That didn&apos;t save. Try again.</p>}
    </Page>
  );
}
