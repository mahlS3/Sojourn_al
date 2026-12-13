"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export default function BookHero() {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [edited, setEdited] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setOpen(true), reduce ? 0 : 1400);
    const t2 = setTimeout(() => setEdited(true), reduce ? 0 : 3000);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [reduce]);

  const dur = reduce ? 0 : 1.4;
  return (
    <section className="relative flex min-h-[100svh] flex-col items-center justify-center gap-8 overflow-hidden px-4 py-16 text-center">
      <p className="font-hand text-2xl opacity-70">a travel scrapbook for every taste</p>

      <motion.button
        animate={{ x: open ? "50%" : "0%" }}
        transition={{ duration: dur, ease: [0.6, 0.05, 0.2, 1] }}
        aria-label={open ? "Close the book" : "Open the book"}
        onClick={() => { setOpen((o) => !o); if (open) setEdited(false); else setTimeout(() => setEdited(true), 1600); }}
        className="relative h-[min(60vw,22rem)] w-[min(44vw,16rem)] cursor-pointer [perspective:1600px] focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--accent)]"
      >
        {/* inside page: sits under the cover, to the right of the spine */}
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-r-md bg-[#fbf5e6] shadow-xl ring-1 ring-black/10">
          <h1 className="font-display text-[clamp(1.5rem,5.2vw,2.6rem)] leading-none">
            <span>Sojourn</span><span className="relative inline-block text-[var(--accent)]">
              <AnimatePresence mode="wait" initial={false}>
                {edited ? (
                  <motion.span key="al" className="inline-block" initial={{ rotateX: -90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ duration: reduce ? 0 : 0.6 }}>al</motion.span>
                ) : (
                  <motion.span key="er" className="inline-block line-through decoration-2" exit={{ rotateX: 90, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.4 }}>er</motion.span>
                )}
              </AnimatePresence>
            </span>
          </h1>
          <p className="font-hand mt-3 text-xl opacity-70">{edited ? "your journey, kept." : "…"}</p>
        </div>
        {/* cover: front face + lining on its back face */}
        <motion.div
          className="absolute inset-0 origin-left [transform-style:preserve-3d]"
          animate={{ rotateY: open ? -168 : 0 }}
          transition={{ duration: dur, ease: [0.6, 0.05, 0.2, 1] }}
        >
          <div className="absolute inset-0 rounded-r-md bg-[#7a2e1d] shadow-2xl [backface-visibility:hidden]">
            <div className="absolute inset-3 rounded border border-[#e9c98a]/60" />
            <div className="flex h-full items-center justify-center">
              <span className="font-display text-[clamp(1.1rem,3.6vw,1.9rem)] text-[#e9c98a]">Sojourner</span>
            </div>
          </div>
          <div className="absolute inset-0 rounded-r-md bg-[#e8dcc0] [backface-visibility:hidden] [transform:rotateY(180deg)]" />
        </motion.div>
      </motion.button>

      <p className="max-w-md text-lg opacity-80">Make pages that feel like you. Vintage, emo, anime, party, minimalist — and more on the way.</p>
      <a href="#templates" className="rounded-full bg-[var(--ink)] px-6 py-3 text-[var(--paper)] transition hover:opacity-85">Grab free templates</a>
      <a href="#story" aria-label="Scroll to our story" className="absolute bottom-6 animate-bounce opacity-50">↓</a>
    </section>
  );
}
