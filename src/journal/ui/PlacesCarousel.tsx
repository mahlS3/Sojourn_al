"use client";

import useEmblaCarousel from "embla-carousel-react";
import { Heart } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { countryByCode } from "../countries";
import { patch } from "../db";
import { prettyDate } from "../time";
import { isBucketList } from "../trip";
import type { Trip } from "../types";
import { useCalmMotion } from "./AppNav";
import { Thumb } from "./bits";
import { go } from "./hooks";

/** The city or country the traveller picked, never a code. Falls back to the trip's own name. */
export function placeName(t: Trip): string {
  return t.destination?.name?.trim() || countryByCode(t.destination?.countryCode)?.name || t.title;
}

/** Favourites first, then the rest in the order given. */
export function favouritesFirst(trips: Trip[]): Trip[] {
  return [...trips.filter((t) => t.favourite), ...trips.filter((t) => !t.favourite)];
}

export function toggleFavourite(t: Trip) {
  return patch("trips", t.id, { favourite: !t.favourite });
}

/**
 * After the dark Japan reference: names slide along above, the chosen card sits in the middle
 * with its neighbours peeking in, and a hard flick glides past several cards before settling.
 */
export default function PlacesCarousel({ trips }: { trips: Trip[] }) {
  const calm = useCalmMotion();
  const reduce = useReducedMotion();
  const still = calm || !!reduce;
  const [ref, api] = useEmblaCarousel({ align: "center", skipSnaps: true, containScroll: false, duration: still ? 12 : 28 });
  const [at, setAt] = useState(0);

  const onSelect = useCallback(() => api && setAt(api.selectedScrollSnap()), [api]);
  useEffect(() => {
    if (!api) return;
    api.on("select", onSelect).on("reInit", onSelect);
    return () => {
      api.off("select", onSelect).off("reInit", onSelect);
    };
  }, [api, onSelect]);

  const current = trips[Math.min(at, trips.length - 1)];

  return (
    <section aria-roledescription="carousel" aria-label="Places" className="-mx-5 rounded-[2rem] px-0 pb-6 pt-5" style={{ background: "var(--sj-dark)" }}>
      {/* Names slide along with the cards: the chosen one big in the middle, its neighbours small at the sides. */}
      <div className="relative mb-4 h-12 overflow-hidden" aria-hidden>
        {trips.map((t, i) => {
          const d = i - at;
          return (
            <span key={t.id} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
              <motion.button
                tabIndex={-1}
                onClick={() => api?.scrollTo(i)}
                initial={false}
                animate={{ x: d * 118, opacity: Math.abs(d) > 1 ? 0 : d === 0 ? 1 : 0.55, scale: d === 0 ? 1 : 0.72 }}
                transition={still ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 30 }}
                className="block whitespace-nowrap font-serif text-2xl"
                style={{ color: "var(--sj-dark-fg)", pointerEvents: Math.abs(d) > 1 ? "none" : "auto" }}
              >
                {placeName(t)}
              </motion.button>
            </span>
          );
        })}
      </div>

      <div ref={ref} className="overflow-hidden">
        <ul className="flex touch-pan-y">
          {trips.map((t, i) => {
            const on = i === at;
            const bucket = isBucketList(t);
            return (
              <li
                key={t.id}
                className="min-w-0 shrink-0 grow-0 basis-[68%] px-2"
                aria-roledescription="slide"
                aria-label={`${placeName(t)}, ${i + 1} of ${trips.length}`}
              >
                <div
                  className={`relative aspect-[3/4.1] overflow-hidden rounded-[1.75rem] transition duration-300 motion-reduce:transition-none ${on ? "scale-100 opacity-100" : "scale-[0.88] opacity-60"}`}
                  style={{ background: "var(--sj-dark-card)", boxShadow: on ? "0 18px 40px -18px rgba(0,0,0,0.8)" : undefined }}
                >
                  <button
                    className="absolute inset-0 text-left"
                    onClick={() => (on ? go(`t/${t.id}`) : api?.scrollTo(i))}
                    aria-label={on ? `Open ${placeName(t)}` : `Show ${placeName(t)}`}
                  >
                    {t.coverMediaId ? (
                      <Thumb mediaId={t.coverMediaId} size="preview" className="h-full w-full" />
                    ) : (
                      <span
                        className="grid h-full w-full place-items-center font-serif text-7xl"
                        style={{ background: "linear-gradient(160deg, var(--sj-dark-card-hi), var(--sj-dark-card))", color: "var(--sj-dark-fg-soft)" }}
                        aria-hidden
                      >
                        {placeName(t).slice(0, 1)}
                      </span>
                    )}
                    <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 to-transparent" aria-hidden />
                    <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block truncate font-serif text-[1.35rem] leading-tight text-white">{t.title}</span>
                        <span className="block text-xs text-white/80">
                          {bucket ? "Bucket list" : `${prettyDate(t.startDate, false)} – ${prettyDate(t.endDate, false)}`}
                        </span>
                      </span>
                      <span className="shrink-0 rounded-2xl border border-white/25 bg-white/15 px-3 py-2 text-sm font-medium text-white backdrop-blur">
                        Open
                      </span>
                    </span>
                  </button>
                  <button
                    onClick={() => void toggleFavourite(t)}
                    aria-pressed={!!t.favourite}
                    aria-label={t.favourite ? `Remove ${placeName(t)} from favourites` : `Add ${placeName(t)} to favourites`}
                    className="absolute right-2 top-2 grid h-12 w-12 place-items-center rounded-full"
                  >
                    <span className="grid h-9 w-9 place-items-center rounded-full border border-white/30 bg-black/35 backdrop-blur">
                      <Heart size={17} className="text-white" fill={t.favourite ? "currentColor" : "none"} />
                    </span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="sr-only" aria-live="polite">
        {current ? `${placeName(current)}, ${at + 1} of ${trips.length}` : ""}
      </p>
    </section>
  );
}
