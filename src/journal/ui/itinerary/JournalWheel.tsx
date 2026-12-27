"use client";

import { CameraPlusIcon, PlusIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { db } from "../../db";
import { importPhotos } from "../../media";
import { prettyDate } from "../../time";
import { sceneFor, tripArt } from "../../trip-art";
import type { Day, Trip } from "../../types";
import { Thumb } from "../bits";
import type { DayCover } from "./data";
import { DayDial, DayPhoto, pad, useDayWheel } from "./DayDial";

/** Height under each day's photo: "Best of the day" and the next day peeking. */
const BELOW = 224;

/**
 * The trip journal, after Mahlet's post N° 002 (26 Dec mockup frame 2): one screen per day, the
 * day's photo filling the screen behind the number dial, then the best of the day and the next day
 * peeking. Same scroll-linked dial as the itinerary Wheel (DayDial), here always shown, in white.
 */
export function JournalWheel({
  trip,
  covers,
  onOpenDay,
  onCurrent,
}: {
  trip: Trip;
  covers: DayCover[];
  onOpenDay: (date: string) => void;
  onCurrent?: (i: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const wheel = useDayWheel(box, covers.length);
  const art = tripArt(sceneFor(trip), trip.id, trip.destination?.countryCode ?? null);
  const { current } = wheel;
  useEffect(() => onCurrent?.(current), [current, onCurrent]);

  return (
    <div className="relative h-full">
      <div
        ref={box}
        className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {covers.map((c, i) => (
          <JournalDay
            key={c.day.id}
            trip={trip}
            cover={c}
            index={i}
            next={covers[i + 1]}
            art={art}
            onOpen={() => onOpenDay(c.day.date)}
            onNext={() => wheel.goTo(i + 1)}
          />
        ))}
      </div>
      <DayDial
        wheel={wheel}
        count={covers.length}
        light
        className="absolute left-0 z-10"
        style={{ top: `calc((100% - ${BELOW}px) / 2)` }}
      />
    </div>
  );
}

function JournalDay({
  trip,
  cover,
  index,
  next,
  art,
  onOpen,
  onNext,
}: {
  trip: Trip;
  cover: DayCover;
  index: number;
  next?: DayCover;
  art: string;
  onOpen: () => void;
  onNext: () => void;
}) {
  const day = cover.day;
  const picker = usePhotoPicker(trip, day);
  const title = day.title?.trim() || `Day ${pad(index + 1)}`;
  const facts = [
    prettyDate(day.date),
    cover.places ? `${cover.places} place${cover.places > 1 ? "s" : ""}` : null,
    cover.count ? `${cover.count} photo${cover.count > 1 ? "s" : ""}` : null,
  ].filter(Boolean);
  const photos = cover.more.slice(0, 2);

  return (
    <section className="flex h-full snap-start flex-col" style={{ scrollSnapStop: "always" }}>
      {picker.input}
      <div className="relative min-h-0 flex-1">
        <button
          type="button"
          onClick={onOpen}
          className="absolute inset-0 overflow-hidden text-left"
          aria-label={`Day ${index + 1}, ${title}, ${prettyDate(day.date)}. Open the day`}
        >
          <DayPhoto mediaId={cover.cover} art={art} className="absolute inset-0" />
          <span className="absolute inset-0 bg-gradient-to-b from-transparent from-40% to-black/70" aria-hidden />
          <span className="absolute bottom-4 left-24 right-4 text-white">
            <span className="block font-serif text-[26px] leading-tight">{title}</span>
            <span className="mt-0.5 block text-[13px] text-white/85">{facts.join(" · ")}</span>
          </span>
        </button>
        {/* Solid button on the photo, so it reads on any picture (Mahlet, 23 Dec). */}
        <button
          type="button"
          onClick={picker.open}
          disabled={!!picker.busy}
          className="absolute right-3 top-2 flex min-h-11 items-center gap-1.5 rounded-full bg-[#1C1C1A] px-3.5 text-[13px] font-semibold text-white ring-1 ring-white/50"
        >
          <CameraPlusIcon size={17} weight="light" aria-hidden />
          {picker.busy ?? "Add photos"}
        </button>
        <p role="status" aria-live="polite" className="absolute right-3 top-14 max-w-[70%] text-right">
          {picker.done && (
            <span className="inline-block rounded-full bg-[#1C1C1A] px-3 py-1.5 text-[12px] text-white ring-1 ring-white/40">
              {picker.done}
            </span>
          )}
        </p>
      </div>

      <div className="shrink-0 px-3" style={{ height: BELOW }}>
        <div className="flex h-10 items-center justify-between pl-1">
          <p className="text-[11px] tracking-[0.12em] text-[#BDBDBD]">BEST OF THE DAY</p>
          <button type="button" onClick={onOpen} className="hit relative min-h-10 px-2 text-[12px] font-medium text-[#D7A9BF]">
            See all
          </button>
        </div>
        <div className="grid h-[110px] grid-cols-3 gap-1.5">
          {photos.map((m, k) => (
            <button key={m} type="button" onClick={onOpen} className="relative overflow-hidden rounded-[14px]" aria-label={`Photo from day ${index + 1}. Open the day`}>
              <Thumb mediaId={m} size="preview" className="h-full w-full" />
              {cover.moreLabels[k] && (
                <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 to-transparent px-2 pb-1.5 pt-4 text-left text-[11px] font-semibold text-white">
                  {cover.moreLabels[k]}
                </span>
              )}
            </button>
          ))}
          {photos.length < 2 && (
            <button
              type="button"
              onClick={picker.open}
              className={`grid place-items-center content-center gap-1 rounded-[14px] border-[1.5px] border-dashed border-white/30 text-[12px] text-white/75 ${photos.length === 0 ? "col-span-2" : ""}`}
            >
              <PlusIcon size={18} weight="light" aria-hidden />
              Add photos
            </button>
          )}
          <button
            type="button"
            onClick={onOpen}
            className="overflow-hidden rounded-[14px] bg-[#F3E7C8] p-2.5 text-left text-[#3A2F1A]"
            aria-label={cover.note ? `Note: ${cover.note.text}. Open the day` : "Add a few words. Open the day"}
          >
            {cover.note ? (
              <>
                <span className="line-clamp-4 font-serif text-[13px] leading-snug">“{cover.note.text}”</span>
                {cover.note.time && <span className="mt-1.5 block text-[10px] opacity-60">{cover.note.time}</span>}
              </>
            ) : (
              <span className="font-serif text-[13px] leading-snug opacity-70">Today in three words?</span>
            )}
          </button>
        </div>
        {next ? (
          <button
            type="button"
            onClick={onNext}
            className="relative mt-2 flex h-[60px] w-full items-center gap-3 overflow-hidden rounded-[14px] px-3.5 text-left text-white"
            aria-label={`Next: day ${index + 2}, ${next.day.title?.trim() || prettyDate(next.day.date)}`}
          >
            <DayPhoto mediaId={next.cover} art={art} className="absolute inset-0" />
            <span className="absolute inset-0 bg-black/45" aria-hidden />
            <span className="relative font-mono text-[20px] font-bold">{pad(index + 2)}</span>
            <span className="relative truncate font-serif text-[18px]">{next.day.title?.trim() || prettyDate(next.day.date)}</span>
          </button>
        ) : (
          <p className="mt-2 grid h-[60px] place-items-center text-[13px] text-white/55">That&apos;s the last day</p>
        )}
      </div>
    </section>
  );
}

/**
 * Adds photos straight to one day. Photos without a date of their own land on this day; a photo whose
 * camera date is another day of the trip goes to that day, as everywhere else in the app.
 */
function usePhotoPicker(trip: Trip, day: Day) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(null), 4000);
    return () => window.clearTimeout(t);
  }, [done]);

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(`0 of ${files.length}`);
    try {
      const s = await importPhotos(trip, Array.from(files), {
        fallbackDayId: day.id,
        onProgress: (d, t) => setBusy(`${d} of ${t}`),
      });
      const elsewhere = (await db().media.bulkGet(s.mediaIds)).filter((m) => m && m.dayId && m.dayId !== day.id).length;
      setDone(
        [
          s.added ? `${s.added} added` : null,
          s.duplicates ? `${s.duplicates} already here` : null,
          elsewhere ? `${elsewhere} on ${elsewhere > 1 ? "their" : "its"} own day` : null,
          s.failed ? `${s.failed} couldn't be read` : null,
        ]
          .filter(Boolean)
          .join(" · ") || "Nothing added",
      );
    } finally {
      setBusy(null);
      if (ref.current) ref.current.value = "";
    }
  }

  return {
    busy,
    done,
    open: () => ref.current?.click(),
    input: (
      <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
    ),
  };
}
