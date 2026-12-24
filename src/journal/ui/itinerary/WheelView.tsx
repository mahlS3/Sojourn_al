"use client";

import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { prettyDate } from "../../time";
import { sceneFor, tripArt } from "../../trip-art";
import type { Trip } from "../../types";
import { useBlobUrl } from "../hooks";
import type { DayCover } from "./data";

/** Degrees between two day numbers on the dial. */
const STEP = 22;
/** Dial radius in px. Small on purpose: the photo leads (Mahlet, 24 Dec). */
const R = 92;
/** Room the dial takes on the left while you scroll. */
const DIAL_W = 78;
const pad = (n: number) => String(n).padStart(2, "0");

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
  const reduce = useReducedMotion();
  const n = covers.length;
  const { scrollY, scrollYProgress } = useScroll({ container: box });
  const [current, setCurrent] = useState(0);
  const [settled, setSettled] = useState(false);
  const settleTimer = useRef<number | null>(null);

  const sectionH = () => (box.current?.querySelector("section") as HTMLElement | null)?.offsetHeight ?? 1;

  // The whole dial turns with the page. A transform string keeps it on Motion's accelerated path.
  const ring = useTransform(scrollYProgress, [0, 1], ["rotate(0deg)", `rotate(${-(n - 1) * STEP}deg)`]);
  const dayFloat = useTransform(scrollYProgress, (p) => p * Math.max(0, n - 1));

  useMotionValueEvent(scrollY, "change", (y) => {
    const i = Math.min(n - 1, Math.max(0, Math.round(y / sectionH())));
    if (i !== current) setCurrent(i);
  });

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

  function goTo(i: number) {
    const el = box.current;
    if (!el) return;
    const j = Math.min(n - 1, Math.max(0, i));
    el.scrollTo({ top: j * sectionH(), behavior: reduce ? "auto" : "smooth" });
  }

  // Dragging the dial scrolls the page, so the scroll stays the one source of truth.
  const perDayPx = (R * STEP * Math.PI) / 180;
  function onPanStart() {
    if (box.current) box.current.style.scrollSnapType = "none";
    setSettled(false);
  }
  function onPan(_: PointerEvent, info: PanInfo) {
    if (box.current) box.current.scrollTop -= info.delta.y * (sectionH() / perDayPx);
  }
  function onPanEnd(_: PointerEvent, info: PanInfo) {
    const el = box.current;
    if (!el) return;
    const projected = el.scrollTop / sectionH() - (info.velocity.y * 0.2) / perDayPx;
    el.style.scrollSnapType = "";
    goTo(Math.round(projected));
  }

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
      <motion.div
        className="absolute left-0 top-1/2 z-10"
        style={{ width: DIAL_W, height: 2 * R + 40, marginTop: -(R + 20), touchAction: "none" }}
        animate={
          settled
            ? reduce
              ? { opacity: 0 }
              : { x: -DIAL_W + 8, scale: 0.55, opacity: 0 }
            : { x: 0, scale: 1, opacity: 1 }
        }
        transition={{ type: "spring", stiffness: 260, damping: 30 }}
        onPanStart={onPanStart}
        onPan={onPan}
        onPanEnd={onPanEnd}
        aria-hidden={settled}
      >
        <svg className="absolute left-0 top-0 overflow-visible" width={DIAL_W} height={2 * R + 40} aria-hidden>
          <circle cx={-R + 30} cy={R + 20} r={R} fill="none" stroke="currentColor" strokeOpacity={0.18} />
          <circle cx={30} cy={R + 20} r={4} fill="var(--sj-olive)" />
        </svg>
        <motion.div
          className="absolute"
          style={{ left: -R + 30, top: R + 20, width: 0, height: 0, transform: reduce ? undefined : ring }}
        >
          {covers.map((c, i) => (
            <DialNumber
              key={c.day.id}
              i={i}
              n={i + 1}
              dayFloat={dayFloat}
              current={i === current}
              onTap={() => goTo(i)}
            />
          ))}
        </motion.div>
      </motion.div>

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

function DialNumber({
  i,
  n,
  dayFloat,
  current,
  onTap,
}: {
  i: number;
  n: number;
  dayFloat: MotionValue<number>;
  current: boolean;
  onTap: () => void;
}) {
  // Near the middle a number is big and dark, further round it gets small and faint.
  const dist = useTransform(dayFloat, (d) => Math.min(3, Math.abs(d - i)));
  const scale = useTransform(dist, [0, 1, 3], [1.6, 0.95, 0.8]);
  const opacity = useTransform(dist, [0, 1, 2.6, 3], [1, 0.5, 0.25, 0]);
  return (
    <motion.button
      type="button"
      onClick={onTap}
      aria-label={`Day ${n}`}
      aria-current={current ? "step" : undefined}
      className="absolute grid h-11 w-11 place-items-center font-mono text-[15px] font-bold tabular-nums"
      style={{
        left: 0,
        top: 0,
        marginLeft: -22,
        marginTop: -22,
        transform: `rotate(${i * STEP}deg) translateX(${R + 18}px)`,
        color: "var(--sj-trips-fg)",
      }}
    >
      <motion.span style={{ scale, opacity, display: "block" }}>{pad(n)}</motion.span>
    </motion.button>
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
  const url = useBlobUrl(cover.cover, "preview");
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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url ?? art}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
          style={url ? undefined : { objectPosition: "bottom", background: "#E7EAD8" }}
          draggable={false}
        />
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
