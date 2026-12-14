"use client";
import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

/**
 * A plain page with the word "Sojourn" and a small card that says "er".
 * Scrolling turns the card over, like a reel, and it now says "al".
 */
export default function Hero() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const rotate = useTransform(scrollYProgress, [0.12, 0.6], [0, 180]);
  const lift = useTransform(scrollYProgress, [0.12, 0.36, 0.6], [0, -18, 0]);
  const hint = useTransform(scrollYProgress, [0, 0.1], [1, 0]);
  const tagline = useTransform(scrollYProgress, [0.55, 0.75], [0, 1]);
  const taglineY = useTransform(scrollYProgress, [0.55, 0.75], [14, 0]);

  const face = "backface-hidden absolute inset-0 grid place-items-center rounded-[0.12em] shadow-xl";
  return (
    <section ref={ref} aria-label="Sojournal" className={`relative bg-paper ${reduce ? "" : "h-[240vh]"}`}>
      <h1 className="sr-only">Sojournal, a travel journal and scrapbook for every taste</h1>
      <div className="sticky top-0 flex h-screen flex-col items-center justify-center overflow-hidden px-4">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <span className="blob left-[8%] top-[14%] h-[34vmin] w-[34vmin] bg-coral" />
          <span className="blob right-[10%] top-[10%] h-[30vmin] w-[30vmin] bg-[#5B7FB8] [animation-delay:-6s]" />
          <span className="blob bottom-[12%] left-[22%] h-[26vmin] w-[26vmin] bg-mustard [animation-delay:-11s]" />
          <span className="blob bottom-[8%] right-[18%] h-[32vmin] w-[32vmin] bg-accent/60 [animation-delay:-3s]" />
        </div>
        <div aria-hidden className="relative flex items-center font-serif text-[clamp(2.6rem,12.5vw,10rem)] leading-none tracking-tight text-ink">
          <span>Sojourn</span>
          <div className="relative ml-[0.04em] h-[1.05em] w-[1.3em] [perspective:900px]">
            <motion.div className="preserve-3d absolute inset-0" style={reduce ? { rotateX: 180 } : { rotateX: rotate, y: lift }}>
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
          style={reduce ? undefined : { opacity: tagline, y: taglineY }}
          className="relative mt-10 max-w-md text-center text-lg text-ink/75"
        >
          A travel journal for every taste. Keep the small moments of a trip, in the style that feels like you.
        </motion.p>

        {!reduce && (
          <motion.span style={{ opacity: hint }} className="absolute bottom-8 text-sm tracking-widest text-ink/50">
            SCROLL
          </motion.span>
        )}
      </div>
    </section>
  );
}
