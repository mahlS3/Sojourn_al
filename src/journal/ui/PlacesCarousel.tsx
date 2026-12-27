"use client";

import { sceneFor, tripArt } from "../trip-art";

import useEmblaCarousel from "embla-carousel-react";
import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { countryByCode } from "../countries";
import { patch } from "../db";
import { prettyDate } from "../time";
import { isBucketList } from "../trip";
import type { Trip } from "../types";
import { useCalmMotion } from "./AppNav";
import { Thumb } from "./bits";
import { go } from "./hooks";
import { PlaceCard } from "./kit/PlaceCard";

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
export default function PlacesCarousel({ trips, onCurrent }: { trips: Trip[]; onCurrent?: (t: Trip | undefined) => void }) {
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

  // Scale tween (Embla's own "scale" example): cards shrink and fade with their distance from the
  // centre as you drag, so the motion follows the finger instead of snapping between two sizes.
  const tweenNodes = useRef<HTMLElement[]>([]);
  const nameNodes = useRef<(HTMLButtonElement | null)[]>([]);
  const tween = useCallback(() => {
    if (!api) return;
    const snaps = api.scrollSnapList();
    const gaps = Math.max(snaps.length - 1, 1);
    const progress = api.scrollProgress();
    snaps.forEach((snap, i) => {
      const node = tweenNodes.current[i];
      if (!node) return;
      const d = Math.min(Math.abs((snap - progress) * gaps), 1);
      node.style.transform = `scale(${(1 - d * 0.12).toFixed(3)})`;
      node.style.opacity = (1 - d * 0.4).toFixed(3);
    });
    const pos = progress * gaps;
    nameNodes.current.forEach((el, i) => {
      if (!el) return;
      const off = i - pos;
      const d = Math.min(Math.abs(off), 1.5);
      el.style.transform = `translateX(${(off * 118).toFixed(1)}px) scale(${(1 - Math.min(d, 1) * 0.28).toFixed(3)})`;
      el.style.opacity = d >= 1.5 ? "0" : (1 - Math.min(d, 1) * 0.5).toFixed(3);
      el.style.pointerEvents = d > 1.2 ? "none" : "auto";
    });
  }, [api]);
  useEffect(() => {
    if (!api) return;
    tweenNodes.current = api.slideNodes().map((n) => n.querySelector<HTMLElement>("[data-tween]")!).filter(Boolean);
    tween();
    api.on("scroll", tween).on("reInit", tween).on("slideFocus", tween);
    return () => {
      api.off("scroll", tween).off("reInit", tween).off("slideFocus", tween);
    };
  }, [api, tween]);

  const current = trips[Math.min(at, trips.length - 1)];
  useEffect(() => {
    onCurrent?.(current);
  }, [current, onCurrent]);

  return (
    <section aria-roledescription="carousel" aria-label="Places" className="-mx-5 px-0 pb-4 pt-3">
      {/* Names ride along with the cards, following the finger: the centred one full size, its
          neighbours smaller and faded at the sides (positions set in the scroll tween). */}
      <div className="relative mx-4 mb-4 h-12 overflow-hidden rounded-full border border-white/60 bg-white/55 backdrop-blur-md" aria-hidden>
        {trips.map((t, i) => (
          <span key={t.id} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <button
              ref={(el) => {
                nameNodes.current[i] = el;
              }}
              tabIndex={-1}
              onClick={() => api?.scrollTo(i)}
              className="hit relative block whitespace-nowrap font-serif text-2xl will-change-transform"
              style={{ color: "var(--sj-olive)", opacity: i === 0 ? 1 : 0.5, transform: `translateX(${i * 118}px) scale(${i === 0 ? 1 : 0.72})` }}
            >
              {placeName(t)}
            </button>
          </span>
        ))}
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
                <div data-tween className="origin-center will-change-transform">
                <PlaceCard
                  name={placeName(t)}
                  title={t.title}
                  sub={bucket ? "Bucket list" : `${prettyDate(t.startDate, false)} – ${prettyDate(t.endDate, false)}`}
                  active={on}
                  favourite={!!t.favourite}
                  picture={
                    t.coverMediaId ? (
                      <Thumb mediaId={t.coverMediaId} size="preview" className="h-full w-full" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element -- an inline SVG drawing
                      <img src={tripArt(sceneFor(t), t.id, t.destination?.countryCode)} alt="" aria-hidden className="h-full w-full object-cover object-bottom" draggable={false} />
                    )
                  }
                  onOpen={() => (on ? go(`t/${t.id}`) : api?.scrollTo(i))}
                  onFavourite={() => void toggleFavourite(t)}
                />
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
