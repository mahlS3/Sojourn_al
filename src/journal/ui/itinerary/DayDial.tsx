"use client";

import { useCalmMotion } from "../AppNav";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { useState, type CSSProperties, type RefObject } from "react";
import { useBlobUrl } from "../hooks";

/** Degrees between two day numbers on the dial. */
export const STEP = 22;
/** Dial radius in px. Small on purpose: the photo leads (Mahlet, 24 Dec). */
export const R = 92;
/** Room the dial takes on the left. */
export const DIAL_W = 78;
export const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The scroll side of the day dial, shared by the itinerary Wheel and the trip journal.
 * Motion's useScroll over a native scroll container with CSS snap: each direct <section> child is one
 * day. The scroll stays the one source of truth; tapping or dragging the dial only scrolls the box.
 */
export function useDayWheel(box: RefObject<HTMLDivElement | null>, n: number, onPanStart?: () => void) {
  // UX guide §5: the phone setting or the app's own Calm motion switch.
  const calm = useCalmMotion();
  const reduce = !!useReducedMotion() || calm;
  const { scrollY, scrollYProgress } = useScroll({ container: box });
  const [current, setCurrent] = useState(0);
  // The scroll box is read through a function: the dial writes its scroll position and snap style.
  const scroller = (): HTMLDivElement | null => box.current;
  const sectionH = () => (scroller()?.querySelector(":scope > section") as HTMLElement | null)?.offsetHeight ?? 1;

  // The whole dial turns with the page. A transform string keeps it on Motion's accelerated path.
  const ring = useTransform(scrollYProgress, [0, 1], ["rotate(0deg)", `rotate(${-(n - 1) * STEP}deg)`]);
  const dayFloat = useTransform(scrollYProgress, (p) => p * Math.max(0, n - 1));

  useMotionValueEvent(scrollY, "change", (y) => {
    const i = Math.min(n - 1, Math.max(0, Math.round(y / sectionH())));
    if (i !== current) setCurrent(i);
  });

  function goTo(i: number) {
    const el = scroller();
    if (!el) return;
    const j = Math.min(n - 1, Math.max(0, i));
    el.scrollTo({ top: j * sectionH(), behavior: reduce ? "auto" : "smooth" });
  }

  // Dragging the dial scrolls the page.
  const perDayPx = (R * STEP * Math.PI) / 180;
  const pan = {
    onPanStart() {
      const el = scroller();
      if (el) el.style.scrollSnapType = "none";
      onPanStart?.();
    },
    onPan(_: PointerEvent, info: PanInfo) {
      const el = scroller();
      if (el) el.scrollTop -= info.delta.y * (sectionH() / perDayPx);
    },
    onPanEnd(_: PointerEvent, info: PanInfo) {
      const el = scroller();
      if (!el) return;
      const projected = el.scrollTop / sectionH() - (info.velocity.y * 0.2) / perDayPx;
      el.style.scrollSnapType = "";
      goTo(Math.round(projected));
    },
  };

  return { reduce, current, goTo, ring, dayFloat, pan };
}

export type DayWheel = ReturnType<typeof useDayWheel>;

/**
 * The dial itself: mono day numbers on an arc whose centre sits off the left edge, after the WOVE
 * dial Mahlet picked (24 Dec). Place it with className/style; extra Motion props (animate) pass through.
 */
export function DayDial({
  wheel,
  count,
  light = false,
  className = "",
  style,
  animate,
  hidden,
}: {
  wheel: DayWheel;
  count: number;
  /** White numbers, for a dial over a photo. */
  light?: boolean;
  className?: string;
  style?: CSSProperties;
  animate?: Parameters<typeof motion.div>[0]["animate"];
  hidden?: boolean;
}) {
  return (
    <motion.div
      className={className}
      style={{ width: DIAL_W, height: 2 * R + 40, marginTop: -(R + 20), touchAction: "none", ...style }}
      animate={animate}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}
      onPanStart={wheel.pan.onPanStart}
      onPan={wheel.pan.onPan}
      onPanEnd={wheel.pan.onPanEnd}
      aria-hidden={hidden}
    >
      <svg className="absolute left-0 top-0 overflow-visible" width={DIAL_W} height={2 * R + 40} aria-hidden>
        <circle cx={-R + 30} cy={R + 20} r={R} fill="none" stroke={light ? "#fff" : "currentColor"} strokeOpacity={light ? 0.28 : 0.18} />
        <circle cx={30} cy={R + 20} r={4} fill={light ? "#fff" : "var(--sj-olive)"} />
      </svg>
      <motion.div
        className="absolute"
        style={{ left: -R + 30, top: R + 20, width: 0, height: 0, transform: wheel.reduce ? undefined : wheel.ring }}
      >
        {Array.from({ length: count }, (_, i) => (
          <DialNumber
            key={i}
            i={i}
            dayFloat={wheel.dayFloat}
            current={i === wheel.current}
            light={light}
            onTap={() => wheel.goTo(i)}
          />
        ))}
      </motion.div>
    </motion.div>
  );
}

function DialNumber({
  i,
  dayFloat,
  current,
  light,
  onTap,
}: {
  i: number;
  dayFloat: MotionValue<number>;
  current: boolean;
  light: boolean;
  onTap: () => void;
}) {
  // Near the middle a number is big and bright, further round it gets small and faint.
  const dist = useTransform(dayFloat, (d) => Math.min(3, Math.abs(d - i)));
  const scale = useTransform(dist, [0, 1, 3], light ? [2.6, 1, 0.85] : [1.6, 0.95, 0.8]);
  const opacity = useTransform(dist, [0, 1, 2.6, 3], [1, 0.55, 0.3, 0]);
  return (
    <motion.button
      type="button"
      onClick={onTap}
      aria-label={`Day ${i + 1}`}
      aria-current={current ? "step" : undefined}
      className="absolute grid h-11 w-11 place-items-center font-mono text-[15px] font-bold tabular-nums"
      style={{
        left: 0,
        top: 0,
        marginLeft: -22,
        marginTop: -22,
        transform: `rotate(${i * STEP}deg) translateX(${R + 18}px)`,
        color: light ? "#fff" : "var(--sj-trips-fg)",
        textShadow: light ? "0 1px 6px rgba(0,0,0,0.55)" : undefined,
      }}
    >
      <motion.span style={{ scale, opacity, display: "block" }}>{pad(i + 1)}</motion.span>
    </motion.button>
  );
}

/** A day's cover photo filling its box, or the trip's drawing when the day has no photo yet. */
export function DayPhoto({ mediaId, art, className = "" }: { mediaId: string | null; art: string; className?: string }) {
  const url = useBlobUrl(mediaId, "preview");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url ?? art}
      alt=""
      className={`h-full w-full object-cover ${className}`}
      style={url ? undefined : { objectPosition: "bottom", background: "#E7EAD8" }}
      draggable={false}
    />
  );
}
