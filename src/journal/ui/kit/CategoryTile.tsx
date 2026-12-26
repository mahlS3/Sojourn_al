"use client";

import { useId } from "react";
import { motion } from "motion/react";
import { CheckIcon } from "@phosphor-icons/react";
import type { Category } from "../../categories";
import { CategoryArt } from "./CategoryArt";

/** Sky colour behind each category's little scene (26 Dec mockup, frame 7b). */
const SKY: Record<string, string> = {
  food: "#F3D9C4",
  activities: "#E4EAD8",
  stays: "#EFE7DA",
  spots: "#E6ECDD",
  landmarks: "#DCE6EE",
  culture: "#EBDDF0",
  nature: "#D9EBE4",
  nightlife: "#DCDDEA",
  shopping: "#F1E3D8",
  markets: "#F2E6CC",
  daytrips: "#DDE7EA",
  events: "#EEDDE3",
};
const SKIES = Object.values(SKY);

/** A steady sky for categories of the person's own, picked from the same soft set. */
export function skyFor(id: string) {
  if (SKY[id]) return SKY[id];
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return SKIES[h % SKIES.length];
}

/**
 * The small illustrated scene on a category tile: a sky that fades to linen, a soft sun and two
 * olive hills (hints of olive, not all olive). Plain SVG, as drawn in the mockup's scene().
 */
function Scene({ sky }: { sky: string }) {
  const id = `sky${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 160 120"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky} />
          <stop offset="1" stopColor="#FFF6EA" />
        </linearGradient>
      </defs>
      <rect width="160" height="120" fill={`url(#${id})`} />
      <circle cx="128" cy="26" r="12" fill="#F7E3C2" />
      <path d="M0 92 Q40 70 80 86 T160 80 V120 H0Z" fill="#A9BC94" />
      <path d="M0 104 Q50 88 100 100 T160 96 V120 H0Z" fill="#6E8C5E" />
    </svg>
  );
}

/**
 * One tile of the category picker (26 Dec mockup, frame 7b). Picked: bright, olive outline, a
 * small olive tick and an olive label strip. Not picked: the scene goes soft and grey with a
 * linen label strip. The whole tile is the tap target.
 */
export function CategoryTile({
  category: c,
  on,
  onToggle,
}: {
  category: Category;
  on: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={c.description ? `${c.label}: ${c.description}` : c.label}
      onClick={() => onToggle(c.id)}
      whileTap={{ scale: 0.97 }}
      className={`relative block h-32 w-full overflow-hidden rounded-[18px] text-left transition-[filter,box-shadow] duration-200 ${
        on
          ? "border-2 border-[var(--sj-olive)] shadow-[0_8px_18px_-12px_rgba(44,66,38,0.7)]"
          : "border border-[#E3DED4] [filter:saturate(0.35)_brightness(1.04)]"
      }`}
    >
      <Scene sky={skyFor(c.id)} />
      <span className="absolute top-4 left-1/2 -translate-x-1/2 opacity-90">
        <CategoryArt
          id={c.id}
          icon={c.icon}
          size={44}
          color={on ? "var(--sj-drawer)" : "#6E8C5E"}
        />
      </span>
      {on && (
        <motion.span
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.15 }}
          aria-hidden
          className="absolute top-2 right-2 grid h-[22px] w-[22px] place-items-center rounded-full bg-[var(--sj-olive)] text-white"
        >
          <CheckIcon size={12} weight="bold" />
        </motion.span>
      )}
      <span
        className={`absolute inset-x-0 bottom-0 px-2.5 pt-1.5 pb-[7px] backdrop-blur-sm ${
          on
            ? "bg-[rgba(44,66,38,0.82)] text-white"
            : "bg-[rgba(255,249,243,0.88)] text-[var(--sj-trips-fg)]"
        }`}
      >
        <span className="block text-sm font-semibold">{c.label}</span>
        {c.description && (
          <span className="line-clamp-2 block text-[11px] leading-[1.25]">
            {c.description}
          </span>
        )}
      </span>
    </motion.button>
  );
}
