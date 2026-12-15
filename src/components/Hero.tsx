"use client";
import { motion, useReducedMotion } from "motion/react";

/**
 * One calm screen under the header: the word "Sojourn" and a small card that says "er".
 * A moment after the page opens the card turns over by itself and now says "al".
 * Nothing here takes over the page's scrolling.
 */
export default function Hero() {
  const reduce = useReducedMotion();
  const face = "backface-hidden absolute inset-0 grid place-items-center rounded-[0.12em] shadow-[0_14px_30px_-12px_rgba(23,43,70,0.45)]";
  return (
    <section aria-label="Sojournal" className="relative bg-paper">
      <h1 className="sr-only">Sojournal, a travel journal and scrapbook for every taste</h1>
      <div className="flex min-h-[100svh] flex-col items-center justify-center px-4 pb-10 pt-24">
        <div aria-hidden className="relative flex items-center font-serif text-[clamp(2.6rem,12.5vw,10rem)] leading-none tracking-tight text-ink">
          <span>Sojourn</span>
          <div className="relative ml-[0.04em] h-[1.05em] w-[1.3em] [perspective:900px]">
            <motion.div
              className="preserve-3d absolute inset-0"
              initial={reduce ? { rotateX: 180 } : { rotateX: 0, y: 0 }}
              animate={reduce ? { rotateX: 180 } : { rotateX: 180, y: [0, -18, 0] }}
              transition={{ delay: 1.1, duration: 1.2, ease: [0.65, 0, 0.35, 1] }}
            >
              <div className={`${face} bg-navy text-cream`}>
                <span className="italic">er</span>
              </div>
              <div className={`${face} bg-accent text-cream [transform:rotateX(180deg)]`}>
                <span className="italic">al</span>
              </div>
            </motion.div>
          </div>
        </div>

        <motion.p
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: reduce ? 0 : 2.2, duration: 0.7 }}
          className="relative mt-10 max-w-md text-center text-lg text-ink/75"
        >
          A travel journal for every taste. Keep the small moments of a trip, in the style that feels like you.
        </motion.p>
      </div>
    </section>
  );
}
