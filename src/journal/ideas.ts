/**
 * A bucket list as one pile (26 Dec mockup, frame 4): every idea in one loose list, no Day 1, Day 2
 * until the person puts an idea on a day. Filter chips: All, then the list's categories.
 */
import { itemCategory, type Category } from "./categories";
import type { Item } from "./types";

export type PileEntry = { item: Item; cat: Category | null };
export type PileChip = { id: string | null; label: string };

/** The ideas in the pile, newest first, with the category each one sits in. Deleted ones are left out. */
export function ideasPile(items: Item[], cats: Category[]): PileEntry[] {
  return items
    .filter((i) => !i.deleted)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((item) => ({ item, cat: itemCategory(item, cats) }));
}

/** Only the ideas in one category; null keeps them all. */
export function filterPile(pile: PileEntry[], catId: string | null): PileEntry[] {
  return catId ? pile.filter((e) => e.cat?.id === catId) : pile;
}

/** "All 5", then one chip for each of the list's categories. */
export function pileChips(pile: PileEntry[], cats: Category[]): PileChip[] {
  return [
    { id: null, label: `All ${pile.length}` },
    ...cats.map((c) => ({ id: c.id, label: c.label })),
  ];
}
