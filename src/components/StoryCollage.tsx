"use client";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";

// Positions are % of the stage on large screens; small screens fall back to a tilted grid.
type Photo = { src: string; alt: string; left: number; top: number; width: number; rot: number; tape: string; ratio: string };
const PHOTOS: Photo[] = [
  { src: "/images/story/burgundy-bus.jpg", alt: "Mahlet walking past a burgundy bus in Bangkok", left: 29, top: 75, width: 25, rot: -3, tape: "tape-mustard", ratio: "aspect-[4/3]" },
  { src: "/images/story/bangkok-sunrise.jpg", alt: "Sunrise over the Bangkok skyline", left: 1, top: 3, width: 21, rot: -6, tape: "tape-plum", ratio: "aspect-[4/3]" },
  { src: "/images/story/bangkok-5.jpg", alt: "A black cat on a shiny tiled floor", left: 5, top: 36, width: 16, rot: 5, tape: "tape-mustard", ratio: "aspect-square" },
  { src: "/images/story/mirror-selfie-thai-mural.jpg", alt: "Mirror selfie in front of a Thai mural", left: 2, top: 66, width: 19, rot: -3, tape: "tape-sage", ratio: "aspect-[4/5]" },
  { src: "/images/story/heron-garden.jpg", alt: "A heron standing in a garden", left: 77, top: 2, width: 21, rot: 6, tape: "tape-mocha", ratio: "aspect-[4/3]" },
  { src: "/images/story/bangkok-3.jpg", alt: "A Thai pavilion by a pond in a park", left: 79, top: 33, width: 19, rot: -5, tape: "tape-plum", ratio: "aspect-[4/3]" },
  { src: "/images/story/bangkok-8.jpg", alt: "Latte and cake on a café table", left: 76, top: 62, width: 17, rot: 4, tape: "tape-sage", ratio: "aspect-[4/5]" },
];
// Stickers (mushroom, tuk-tuk, ...) go here once the Canva cut-outs are in public/images/stickers.
const STICKERS: { src: string; left: number; top: number; width: number; rot: number }[] = [];

function Polaroid({ p, i, grid }: { p: Photo; i: number; grid?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.figure
      drag={!reduce && !grid}
      dragMomentum={false}
      whileDrag={{ scale: 1.05, zIndex: 30 }}
      initial={reduce ? false : { opacity: 0, y: -80, scale: 1.12, rotate: p.rot + (i % 2 ? 16 : -16) }}
      whileInView={{ opacity: 1, y: 0, scale: 1, rotate: p.rot }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ type: "spring", stiffness: 120, damping: 14, delay: 0.1 + i * 0.12 }}
      className={`${grid ? "" : "absolute cursor-grab"} bg-white p-2 pb-7 shadow-[0_8px_18px_rgba(0,0,0,0.22)]`}
      style={grid ? undefined : { left: `${p.left}%`, top: `${p.top}%`, width: `${p.width}%`, zIndex: i + 1 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/assets/${p.tape}.svg`} alt="" className="pointer-events-none absolute -top-3 left-1/2 w-1/2 -translate-x-1/2 -rotate-3" />
      <div className={`relative w-full overflow-hidden ${p.ratio}`}>
        <Image src={p.src} alt={p.alt} fill sizes="(max-width: 1024px) 45vw, 22vw" className="pointer-events-none object-cover" draggable={false} />
      </div>
    </motion.figure>
  );
}

export default function StoryCollage() {
  return (
    <>
      {/* Large screens: photos scattered around the big word */}
      <div className="relative mx-auto hidden h-[860px] max-w-[1400px] lg:block">
        <h2 className="absolute inset-x-0 top-[12%] text-center font-serif text-[clamp(6rem,13vw,14rem)] font-medium leading-none tracking-tighter text-navy">
          Bangk<span className="italic text-accent">o</span>k
        </h2>
        <div className="absolute left-1/2 top-[44%] z-40 w-[30%] -translate-x-1/2 rounded-2xl bg-white p-7 shadow-2xl ring-1 ring-ink/10">
          <p className="font-hand text-2xl text-accent">our story</p>
          <StoryText />
        </div>
        {PHOTOS.map((p, i) => <Polaroid key={p.src} p={p} i={i} />)}
        {STICKERS.map((s) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={s.src} src={s.src} alt="" style={{ left: `${s.left}%`, top: `${s.top}%`, width: `${s.width}%`, rotate: `${s.rot}deg` }}
            className="pointer-events-none absolute z-20 drop-shadow-md" />
        ))}
      </div>

      {/* Small screens */}
      <div className="lg:hidden">
        <h2 className="text-center font-serif text-[clamp(4.5rem,22vw,9rem)] font-medium leading-none tracking-tighter">Bangkok</h2>
        <div className="mx-auto mt-8 max-w-md rounded-2xl bg-white p-6 shadow-lg ring-1 ring-ink/10">
          <p className="font-hand text-2xl text-accent">our story</p>
          <StoryText />
        </div>
        <div className="mx-auto mt-10 grid max-w-md grid-cols-2 gap-5">
          {PHOTOS.slice(0, 6).map((p, i) => <Polaroid key={p.src} p={p} i={i} grid />)}
        </div>
      </div>
    </>
  );
}

function StoryText() {
  return (
    <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-muted">
      <p className="font-serif text-2xl leading-tight text-ink">Thailand, December 2026. Compiled.</p>
      <p>A brass 9 on a door. A bronze pig. Lipstick on a coffee lid. A heron in a garden.</p>
      <p>I make things and rarely feel they&apos;re good enough to keep. This is the trip, pinned down, so I can hold on to it.</p>
      <p className="font-hand text-2xl text-ink">— Mahlet</p>
    </div>
  );
}
