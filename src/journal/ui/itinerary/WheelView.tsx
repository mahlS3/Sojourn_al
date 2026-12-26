"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { prettyDate } from "../../time";
import { sceneFor, tripArt } from "../../trip-art";
import type { Trip } from "../../types";
import type { DayCover } from "./data";
import { DIAL_W, DayDial, DayPhoto, pad, useDayWheel } from "./DayDial";

/**
 * The Wheel layout of the itinerary, after the WOVE numbered dial Mahlet picked (24 Dec).
 *
 * Built on Motion's useScroll over a native scroll container with CSS scroll snap, the pick of the
 * research pass: Motion hands scroll-linked transform and clip-path to the browser's own scroll
 * timeline where it can, so the shrink and grow runs off the main thread and keeps native momentum.
 * - Scrolling: each day's photo grows to full size at the centre and shrinks as it leaves, so the
 *   current day shrinks while the next grows. The dial of day numbers turns with the scroll.
 * - Stopping on a day: the dial tucks into a small tab at the edge and the photo opens to the full
 *   width. Scrolling again brings the dial back.
 * - The dial can be dragged or tapped to jump to a day. Tapping a photo opens that day.
 * - Reduced motion: no scaling, the dial stays put and simply fades.
 */
export function WheelView({
  trip,
  covers,
  onOpenDay,
}: {
  trip: Trip;
  covers: DayCover[];
  onOpenDay: (date: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const n = covers.length;
  const [settled, setSettled] = useState(false);
  const wheel = useDayWheel(box, n, () => setSettled(false));
  const { reduce, current } = wheel;
  const settleTimer = useRef<number | null>(null);

  // Settled: the browser's scrollend where it exists, a short pause after the last scroll otherwise.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const hasEnd = "onscrollend" in window;
    const settleSoon = (ms: number) => {
      if (settleTimer.current) window.clearTimeout(settleTimer.current);
      settleTimer.current = window.setTimeout(() => setSettled(true), ms);
    };
    const onScroll = () => {
      setSettled(false);
      if (!hasEnd) settleSoon(220);
      else if (settleTimer.current) window.clearTimeout(settleTimer.current);
    };
    const onEnd = () => settleSoon(450);
    el.addEventListener("scroll", onScroll, { passive: true });
    if (hasEnd) el.addEventListener("scrollend", onEnd);
    settleSoon(1400);
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (hasEnd) el.removeEventListener("scrollend", onEnd);
      if (settleTimer.current) window.clearTimeout(settleTimer.current);
    };
  }, []);

  const art = tripArt(sceneFor(trip), trip.id, trip.destination?.countryCode ?? null);

  return (
    <div className="relative -mx-4 lg:mx-0" style={{ height: "calc(100dvh - 21rem)", minHeight: 420 }}>
      <div
        ref={box}
        className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ position: "relative" }}
      >
        {covers.map((c, i) => (
          <DaySection
            key={c.day.id}
            container={box}
            cover={c}
            index={i}
            art={art}
            open={settled && i === current}
            reduce={!!reduce}
            onOpen={() => onOpenDay(c.day.date)}
          />
        ))}
        {/* Room so the last day can reach the top and still show it's the end. */}
        <div aria-hidden style={{ height: "14%" }} />
      </div>

      {/* The dial: numbers on an arc whose centre sits off the left edge. */}
      <DayDial
        wheel={wheel}
        count={n}
        className="absolute left-0 top-1/2 z-10"
        animate={
          settled
            ? reduce
              ? { opacity: 0 }
              : { x: -DIAL_W + 8, scale: 0.55, opacity: 0 }
            : { x: 0, scale: 1, opacity: 1 }
        }
        hidden={settled}
      />

      {/* Tucked away: a small tab on the edge with the day number. Tap it to bring the dial back. */}
      <motion.button
        type="button"
        className="absolute left-0 top-1/2 z-10 -mt-5 rounded-r-xl px-1.5 py-2 font-mono text-[13px] font-bold"
        style={{ background: "var(--sj-drawer)", color: "#fff" }}
        initial={false}
        animate={settled ? { x: 0, opacity: 1 } : { x: -40, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        onClick={() => setSettled(false)}
        aria-label={`Day ${current + 1}. Show the day wheel`}
        tabIndex={settled ? 0 : -1}
      >
        {pad(current + 1)}
      </motion.button>
    </div>
  );
}

function DaySection({
  container,
  cover,
  index,
  art,
  open,
  reduce,
  onOpen,
}: {
  container: React.RefObject<HTMLDivElement | null>;
  cover: DayCover;
  index: number;
  art: string;
  open: boolean;
  reduce: boolean;
  onOpen: () => void;
}) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ container, target: ref, offset: ["start end", "end start"] });
  // Full size at the centre, smaller as it comes in and as it leaves.
  const transform = useTransform(scrollYProgress, [0, 0.5, 1], ["scale(0.8)", "scale(1)", "scale(0.8)"]);
  const day = cover.day;
  return (
    <section
      ref={ref}
      className="flex snap-start items-start px-3 pt-2"
      style={{ height: "86%", scrollSnapStop: "always" }}
    >
      <motion.button
        type="button"
        onClick={onOpen}
        className="relative h-[96%] w-full overflow-hidden rounded-[22px] text-left shadow-[0_18px_40px_-22px_rgba(23,43,70,0.6)]"
        style={{ transform: reduce ? undefined : transform, transformOrigin: "60% 50%" }}
        initial={false}
        animate={{
          clipPath: open
            ? "inset(0px 0px 0px 0px round 22px)"
            : `inset(0px 0px 0px ${DIAL_W - 6}px round 22px)`,
        }}
        transition={{ type: "spring", stiffness: 220, damping: 30 }}
        aria-label={`Day ${index + 1}, ${prettyDate(day.date)}. Open the day`}
      >
        <DayPhoto mediaId={cover.cover} art={art} className="absolute inset-0" />
        <span className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/60 to-transparent" aria-hidden />
        <motion.span
          className="absolute bottom-4 right-4 text-white"
          initial={false}
          animate={{ left: open ? 16 : DIAL_W + 10 }}
          transition={{ type: "spring", stiffness: 220, damping: 30 }}
        >
          <span className="block font-serif text-[22px] leading-tight">
            {day.title?.trim() || `Day ${pad(index + 1)}`}
          </span>
          <span className="mt-0.5 block text-[13px] text-white/85">
            Day {pad(index + 1)} · {prettyDate(day.date)}
            {cover.count > 0 && ` · ${cover.count} photo${cover.count > 1 ? "s" : ""}`}
          </span>
        </motion.span>
      </motion.button>
    </section>
  );
}
