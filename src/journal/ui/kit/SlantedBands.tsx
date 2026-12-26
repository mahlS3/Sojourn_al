"use client";

import { motion, useInView } from "motion/react";
import { useRef } from "react";
import { Shine } from "@animate-ui/react/primitives/effects/shine";
import { Slide } from "@animate-ui/react/primitives/effects/slide";
import type { ReactNode } from "react";

/** The green reference's own colours, kept in globals.css as --sj-panel-1..4 so the palette can be
 *  swapped in one place. More than four bands blend between these stops. */
const STOPS = ["--sj-panel-1", "--sj-panel-2", "--sj-panel-3", "--sj-panel-4"];
export function bandTone(i: number, n: number) {
  if (n === STOPS.length) return `var(${STOPS[i]})`;
  const pos = n === 1 ? 0 : (i * (STOPS.length - 1)) / (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.min(lo + 1, STOPS.length - 1);
  const mix = Math.round((pos - lo) * 100);
  return mix === 0
    ? `var(${STOPS[lo]})`
    : `color-mix(in srgb, var(${STOPS[lo]}) ${100 - mix}%, var(${STOPS[hi]}) ${mix}%)`;
}

export type Band = {
  key: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
};

/**
 * Full-width bands with parallel edges rising to the right (slope set by --s on a parent), each a
 * thin white icon over a small white label. Since 26 Dec they have depth (a lit top edge, a soft
 * wash and an inner shadow) so they read as buttons. The last band leaves room for the bottom bar.
 */
export function SlantedBands({
  bands,
  bottomPad = 0,
}: {
  bands: Band[];
  bottomPad?: number;
}) {
  const n = bands.length;
  return (
    <ul className="flex flex-1 flex-col text-white">
      {bands.map((b, i) => (
        // Bands rise into place one after another the first time they come into view
        // (Animate UI Slide; reduce motion turns it into a plain fade).
        <Slide key={b.key} asChild inView inViewOnce offset={28} delay={i * 60}>
          <li
            // The li boxes overlap (each band tucks under the next one's slant), so only the
            // clipped buttons take taps; otherwise the next band's empty li ate taps on the lower
            // half of every band but the last (Mahlet, 26 Dec: only Spots opened).
            // Each band casts a soft shadow up onto the one above, so the seam reads as an edge
            // (mockup 26 Dec, frame 1: "wider bands with depth").
            className="pointer-events-none relative flex flex-1 drop-shadow-[0_-5px_10px_rgba(0,0,0,0.22)]"
            style={{
              zIndex: i + 1,
              marginTop: i === 0 ? 0 : "calc(-1 * var(--s))",
              minHeight: `calc(var(--s) + ${i === n - 1 ? 112 + bottomPad : 112}px)`,
            }}
          >
            <BandButton b={b} i={i} n={n} bottomPad={bottomPad} />
          </li>
        </Slide>
      ))}
    </ul>
  );
}

/**
 * One band. So it reads as tappable (Mahlet, 23 Dec), the first time it scrolls into view a soft
 * light sweeps across it (Animate UI Shine) and its icon gives a small lift (Motion). Both run once
 * and are off under reduce motion. Pressing it shrinks it a touch.
 */
function BandButton({
  b,
  i,
  n,
  bottomPad,
}: {
  b: Band;
  i: number;
  n: number;
  bottomPad: number;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  return (
    <motion.button
      ref={ref}
      onClick={b.onClick}
      whileTap={{ scale: 0.97 }}
      className="pointer-events-auto relative w-full overflow-hidden active:brightness-110"
      style={{
        // Depth so each band reads as a button (mockup .band): a soft light-to-dark wash over the
        // band's own olive and an inner shadow along its bottom.
        background: `linear-gradient(180deg, rgba(255,255,255,0.10), rgba(0,0,0,0.08)), ${bandTone(i, n)}`,
        boxShadow: "inset 0 -14px 24px rgba(0,0,0,0.18)",
        clipPath: "polygon(0 var(--s), 100% 0, 100% 100%, 0 100%)",
        // The next band covers this one's lower slant, so the part you can see runs from half a
        // slant down from the top to half a slant up from the bottom: centre the icon in that.
        paddingTop: "calc(var(--s) / 2)",
        paddingBottom: i === n - 1 ? bottomPad : "calc(var(--s) / 2)",
      }}
    >
      <Shine
        enable={seen}
        color="#ffffff"
        opacity={0.28}
        duration={1100}
        delay={250 + i * 140}
        deg={-20}
        className="absolute inset-0"
      />
      {/* A thin light line along the slanted top edge: the band's raised lip. An inset box shadow
          can't follow a clip-path's slant, so it's drawn as one stretched SVG line. */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 w-full"
        style={{ height: "var(--s)" }}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <line x1="0" y1="100" x2="100" y2="0" stroke="rgba(255,255,255,0.22)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="relative flex h-full w-full flex-col items-center justify-center gap-1.5 px-4">
        <motion.span
          initial={false}
          animate={seen ? { y: [0, -6, 0] } : { y: 0 }}
          transition={{
            duration: 0.7,
            delay: 0.25 + i * 0.14,
            ease: "easeOut",
          }}
        >
          {b.icon}
        </motion.span>
        {/* Always fully shown: no truncation, wraps on a narrow phone rather than cutting off. */}
        <span className="text-center text-[13px] font-semibold leading-tight tracking-[0.04em] [text-shadow:0_1px_2px_rgba(0,0,0,0.25)]">{b.label}</span>
      </span>
    </motion.button>
  );
}
