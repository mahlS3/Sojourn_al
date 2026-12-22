"use client";

import { HeartIcon } from "./icons";
import { motion } from "motion/react";
import type { ReactNode } from "react";

/**
 * A tall dark card for the places carousel, after the Japan reference: picture filling the card,
 * name and dates over a dark fade at the bottom, a glassy Open pill and a heart for favourites.
 * Cards beside the chosen one shrink and fade.
 */
export function PlaceCard({
  name,
  title,
  sub,
  picture,
  active,
  favourite,
  onOpen,
  onFavourite,
}: {
  name: string;
  title: string;
  sub: string;
  picture?: ReactNode;
  active: boolean;
  favourite: boolean;
  onOpen: () => void;
  onFavourite: () => void;
}) {
  return (
    <div
      className={`relative aspect-[3/4.1] overflow-hidden rounded-[1.75rem] transition duration-300 motion-reduce:transition-none ${active ? "scale-100 opacity-100" : "scale-[0.88] opacity-60"}`}
      style={{ background: "var(--sj-dark-card)", boxShadow: active ? "0 18px 40px -18px rgba(0,0,0,0.8)" : undefined }}
    >
      <motion.button whileTap={{ scale: 0.97 }} className="absolute inset-0 text-left" onClick={onOpen} aria-label={active ? `Open ${name}` : `Show ${name}`}>
        {picture ?? (
          <span
            className="grid h-full w-full place-items-center font-serif text-7xl"
            style={{ background: "linear-gradient(160deg, var(--sj-dark-card-hi), var(--sj-dark-card))", color: "var(--sj-dark-fg-soft)" }}
            aria-hidden
          >
            {name.slice(0, 1)}
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 to-transparent" aria-hidden />
        <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2">
          <span className="min-w-0">
            <span className="block truncate font-serif text-[1.35rem] leading-tight text-white">{title}</span>
            <span className="block text-xs text-white/80">{sub}</span>
          </span>
          <span className="shrink-0 rounded-2xl border border-white/25 bg-white/15 px-3 py-2 text-sm font-medium text-white backdrop-blur">Open</span>
        </span>
      </motion.button>
      <button
        onClick={onFavourite}
        aria-pressed={favourite}
        aria-label={favourite ? `Remove ${name} from favourites` : `Add ${name} to favourites`}
        className="absolute right-2 top-2 grid h-12 w-12 place-items-center rounded-full"
      >
        <span className="grid h-9 w-9 place-items-center rounded-full border border-white/30 bg-black/35 backdrop-blur">
          <HeartIcon size={18} className="text-white" weight={favourite ? "fill" : "light"} aria-hidden />
        </span>
      </button>
    </div>
  );
}
