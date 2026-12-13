"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { RotateCcw } from "lucide-react";

/**
 * The opening: a small closed book titled "Sojourner".
 * The cover swings open, and on the first page "er" turns into "al".
 */
export default function BookOpening() {
  const reduce = useReducedMotion();
  // 0 = closed, 1 = cover open, 2 = "er" has turned into "al"
  const [phase, setPhase] = useState(0);
  const [run, setRun] = useState(0);
  const open = reduce || phase >= 1;
  const suffix: "er" | "al" = reduce || phase >= 2 ? "al" : "er";

  useEffect(() => {
    if (reduce) return;
    const t1 = setTimeout(() => setPhase(1), 900);
    const t2 = setTimeout(() => setPhase(2), 2300);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [run, reduce]);

  const replay = () => {
    setPhase(0);
    setRun((r) => r + 1);
  };

  return (
    <section
      aria-label="Sojournal"
      className="relative flex min-h-[92vh] flex-col items-center justify-center overflow-hidden bg-[#e6e9f2] px-6 py-20"
    >
      <h1 className="sr-only">Sojournal</h1>

      <div className="relative h-[300px] w-[440px] max-w-full [perspective:1600px] sm:h-[340px] sm:w-[520px]">
        {/* Left page: shows once the cover has swung over */}
        <div className="absolute inset-y-0 left-0 w-1/2 rounded-l-md bg-[#fbf8f1] shadow-[inset_-12px_0_24px_-12px_rgba(0,0,0,0.25)]">
          <p className="absolute bottom-6 left-6 right-4 font-hand text-xl leading-tight text-muted">
            for the moments you almost didn&apos;t notice
          </p>
        </div>

        {/* Right page: the title */}
        <div className="absolute inset-y-0 right-0 flex w-1/2 items-center justify-center rounded-r-md bg-[#fbf8f1] shadow-[inset_12px_0_24px_-12px_rgba(0,0,0,0.25),0_20px_40px_-20px_rgba(0,0,0,0.35)]">
          <p className="font-serif text-4xl tracking-tight sm:text-5xl" aria-hidden>
            Sojourn
            <span className="relative inline-block w-[1.15em] text-left align-baseline">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={suffix}
                  className={`inline-block ${suffix === "al" ? "text-accent italic" : ""}`}
                  initial={{ y: 18, opacity: 0, filter: "blur(4px)" }}
                  animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                  exit={{ y: -18, opacity: 0, filter: "blur(4px)" }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                >
                  {suffix}
                </motion.span>
              </AnimatePresence>
            </span>
          </p>
        </div>

        {/* The cover, hinged on the spine */}
        <motion.div
          className="preserve-3d absolute inset-y-0 right-0 w-1/2 origin-left"
          initial={false}
          animate={{ rotateY: open ? -178 : 0 }}
          transition={{ duration: reduce ? 0 : 1.4, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-r-md bg-[#24324f] text-[#f3e9d2] shadow-xl">
            <span className="mb-3 h-px w-16 bg-[#f3e9d2]/50" />
            <span className="font-serif text-3xl tracking-tight sm:text-4xl">Sojourner</span>
            <span className="mt-3 h-px w-16 bg-[#f3e9d2]/50" />
          </div>
          <div className="backface-hidden absolute inset-0 rounded-r-md bg-[#24324f] [transform:rotateY(180deg)]" />
        </motion.div>
      </div>

      <motion.div
        className="mt-12 max-w-xl text-center"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: suffix === "al" ? 1 : 0, y: suffix === "al" ? 0 : 12 }}
        transition={{ duration: 0.6, delay: reduce ? 0 : 0.3 }}
      >
        <p className="text-lg text-muted sm:text-xl">
          A travel journal for every taste. Keep the small moments of a trip, in the style that
          feels like you.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#styles"
            className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:opacity-85"
          >
            Find your style
          </a>
          <a
            href="#templates"
            className="rounded-full border border-ink/20 px-5 py-2.5 text-sm font-medium transition hover:bg-ink/5"
          >
            Free templates
          </a>
        </div>
      </motion.div>

      {!reduce && (
        <button
          type="button"
          onClick={replay}
          className="absolute bottom-6 right-6 inline-flex items-center gap-1.5 text-xs text-muted hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Open it again
        </button>
      )}
    </section>
  );
}
