"use client";

import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { pickedFirst, type Category } from "../../categories";
import { CategoryTile } from "./CategoryTile";

/**
 * The category picker's grid (26 Dec mockup, frames 7 and 7b): two columns of illustrated tiles
 * (kit/CategoryTile), every category offered, picked ones on top. When a tile is picked it moves up;
 * the move is Motion's layout animation, which follows the reduce-motion setting.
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
  const spring = { type: "spring", stiffness: 420, damping: 34 } as const;
  return (
    <LayoutGroup>
      <ul className="grid grid-cols-2 gap-2.5" aria-label="Categories">
        <AnimatePresence initial={false}>
          {pickedFirst(all, picked).map(({ c, on }) => (
            <motion.li key={c.id} layout transition={spring}>
              <CategoryTile category={c} on={on} onToggle={onToggle} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </LayoutGroup>
  );
}
