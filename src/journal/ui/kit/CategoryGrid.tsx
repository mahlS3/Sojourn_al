"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { CheckIcon, PlusIcon } from "@phosphor-icons/react";
import type { Category } from "../../categories";
import { CATEGORY_PHOTOS, categoryPhotoSrc } from "../../categoryPhotos";
import { CategoryIcon } from "./CategoryIcon";

/**
 * The category picker's grid, after Mahlet's Pilvento reference: two columns of photo cards with
 * the name over the picture. A round plus adds one; it turns into a mauve check, and picked cards
 * move up to the top in the order they were picked. The move is Motion's layout animation.
 */
export function CategoryGrid({
  all,
  picked,
  onToggle,
}: {
  all: Category[];
  picked: string[];
  onToggle: (id: string) => void;
}) {
  const byId = new Map(all.map((c) => [c.id, c]));
  const chosen = picked
    .map((id) => byId.get(id))
    .filter((c): c is Category => !!c);
  const rest = all.filter((c) => !picked.includes(c.id));
  const spring = { type: "spring", stiffness: 420, damping: 34 } as const;
  const heading = (key: string, text: string) => (
    <motion.li
      key={key}
      layout
      transition={spring}
      className="col-span-2 mt-1 text-xs font-medium tracking-wide text-muted uppercase"
    >
      {text}
    </motion.li>
  );
  const card = (c: Category, on: boolean) => (
    <motion.li key={c.id} layout transition={spring}>
      <Card c={c} on={on} onToggle={onToggle} />
    </motion.li>
  );
  return (
    <LayoutGroup>
      <ul className="grid grid-cols-2 gap-3">
        <AnimatePresence initial={false}>
          {chosen.length > 0 &&
            heading("h-picked", `Your picks · ${chosen.length}`)}
          {chosen.map((c) => card(c, true))}
          {rest.length > 0 &&
            chosen.length > 0 &&
            heading("h-more", "More to add")}
          {rest.map((c) => card(c, false))}
        </AnimatePresence>
      </ul>
    </LayoutGroup>
  );
}

function Card({
  c,
  on,
  onToggle,
}: {
  c: Category;
  on: boolean;
  onToggle: (id: string) => void;
}) {
  const photo = CATEGORY_PHOTOS[c.id];
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={on}
      aria-label={c.label}
      onClick={() => onToggle(c.id)}
      whileTap={{ scale: 0.97 }}
      className={`relative block aspect-[4/3] w-full overflow-hidden rounded-2xl border-2 text-left shadow-[0_8px_18px_-10px_rgba(0,0,0,0.5)] ${on ? "border-[var(--sj-accent)]" : "border-white/70"}`}
      style={{
        background:
          "linear-gradient(160deg, var(--sj-panel-1), var(--sj-panel-4))",
      }}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={categoryPhotoSrc(photo.id)}
          alt=""
          loading="lazy"
          onError={(e) => (e.currentTarget.style.display = "none")}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <span className="absolute inset-0 grid place-items-center pb-6 text-white/80">
          <CategoryIcon icon={c.icon} size={34} />
        </span>
      )}
      <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10" />
      <span className="absolute inset-x-0 bottom-0 p-3 text-white drop-shadow">
        <span className="block text-[15px] font-medium">{c.label}</span>
        {c.blurb && (
          <span className="mt-0.5 line-clamp-2 block text-[12px] leading-snug text-white/85">
            {c.blurb}
          </span>
        )}
      </span>
      <span
        aria-hidden
        className={`absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-full border transition-colors ${
          on
            ? "border-transparent bg-[var(--sj-accent)] text-[var(--sj-accent-fg)]"
            : "border-white/70 bg-black/30 text-white backdrop-blur-sm"
        }`}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={on ? "on" : "off"}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {on ? (
              <CheckIcon size={16} weight="bold" />
            ) : (
              <PlusIcon size={16} weight="bold" />
            )}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );
}
