"use client";

import { useCalmMotion } from "../AppNav";
import { motion, useReducedMotion } from "motion/react";
import { prettyDate } from "../../time";
import { sceneFor, tripArt } from "../../trip-art";
import type { Trip } from "../../types";
import { Thumb } from "../bits";
import { useBlobUrl } from "../hooks";
import type { DayCover } from "./data";

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Highlights: the first view of a trip that's over (Mahlet, 24 Dec). Each day is a big card with
 * its best photo, after the Panora month cards: a starred photo leads, else the first one taken,
 * with up to three more underneath. Cards rise in as they scroll into view (Motion whileInView).
 */
export function HighlightsView({
  trip,
  covers,
  onOpenDay,
}: {
  trip: Trip;
  covers: DayCover[];
  onOpenDay: (date: string) => void;
}) {
  const calm = useCalmMotion();
  const reduce = !!useReducedMotion() || calm;
  const art = tripArt(sceneFor(trip), trip.id, trip.destination?.countryCode ?? null);
  const withPhotos = covers.filter((c) => c.count > 0).length;
  return (
    <div className="-mx-4 -mt-4 min-h-full bg-[#1C1C1A] px-4 pb-10 pt-5 text-white lg:mx-0 lg:rounded-3xl">
      <p className="text-[13px] text-white/70">
        {withPhotos
          ? `The best of each day · ${withPhotos} of ${covers.length} days with photos`
          : "Add photos to a day and its best one shows here"}
      </p>
      <ul className="mt-4 space-y-4">
        {covers.map((c, i) => (
          <motion.li
            key={c.day.id}
            initial={reduce ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ type: "spring", stiffness: 200, damping: 28 }}
          >
            <button type="button" onClick={() => onOpenDay(c.day.date)} className="block w-full text-left">
              <Cover id={c.cover} art={art} />
              <span className="mt-2 flex items-baseline justify-between gap-3 px-1">
                <span className="min-w-0">
                  <span className="block truncate font-serif text-[19px]">
                    {c.day.title?.trim() || `Day ${pad(i + 1)}`}
                  </span>
                  <span className="text-[13px] text-white/65">
                    Day {pad(i + 1)} · {prettyDate(c.day.date)}
                  </span>
                </span>
                {c.count > 0 && (
                  <span className="shrink-0 text-[13px] text-white/65">
                    {c.count} photo{c.count > 1 ? "s" : ""}
                  </span>
                )}
              </span>
            </button>
            {c.more.length > 0 && (
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {c.more.map((m) => (
                  <Thumb key={m} mediaId={m} className="aspect-square w-full rounded-xl" />
                ))}
              </div>
            )}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

function Cover({ id, art }: { id: string | null; art: string }) {
  const url = useBlobUrl(id, "preview");
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url ?? art}
      alt=""
      className="aspect-[4/3] w-full rounded-[20px] object-cover"
      style={url ? undefined : { objectPosition: "bottom", background: "#E7EAD8", opacity: 0.85 }}
      draggable={false}
    />
  );
}
