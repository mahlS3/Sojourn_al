/** Categories a trip is set up with (Mahlet, 22 Dec). Each one is a slanted panel. */
import type { Item, ItemType } from "./types";

export type Category = {
  id: string;
  label: string;
  icon: string;
  types?: ItemType[];
  tag?: string;
  /**
   * One line on what goes in it, shown on the picker's tile. Optional: the 26 Dec mockup (frame 7)
   * gives one only where the name alone doesn't say it (Landmarks, Culture).
   */
  description?: string;
  /** Words in an item's title that put it here even without a tag (temples → Landmarks). */
  keywords?: RegExp;
};

/** Ticked to start. Food includes cafés; Spots is sights and photo spots in one. */
export const DEFAULT_CATEGORIES = ["food", "activities", "stays", "spots"];
/** Up to six fit on one screen; more scroll. */
export const PANEL_CAP = 6;

export const CATALOGUE: Category[] = [
  {
    id: "food",
    label: "Food",
    icon: "utensils",
    types: ["food"],
  },
  {
    id: "activities",
    label: "Activities",
    icon: "compass",
    types: ["activity"],
  },
  {
    id: "stays",
    label: "Stays",
    icon: "bed",
    types: ["stay"],
  },
  {
    id: "spots",
    label: "Spots",
    icon: "spots",
    types: ["place"],
  },
  {
    id: "landmarks",
    label: "Landmarks",
    icon: "bank",
    tag: "landmarks",
    description: "Museums, temples, historic places",
    keywords:
      /\b(museums?|temples?|wat|shrines?|pagodas?|stupas?|cathedrals?|churche?s?|basilicas?|mosques?|synagogues?|monaster(?:y|ies)|palaces?|castles?|forts?|fortress|citadel|monuments?|memorials?|ruins|historic(?:al)?|heritage|old town|landmarks?|galler(?:y|ies))\b/i,
  },
  {
    id: "culture",
    label: "Culture",
    icon: "mask",
    tag: "culture",
    description: "Cooking, Muay Thai or salsa classes, ways into local life",
    keywords:
      /\b(class(?:es)?|workshops?|lessons?|cooking school|tea ceremony|homestay|muay thai|salsa|calligraphy|pottery)\b/i,
  },
  {
    id: "nature",
    label: "Nature",
    icon: "trees",
    tag: "nature",
  },
  {
    id: "nightlife",
    label: "Nightlife",
    icon: "moon",
    tag: "nightlife",
  },
  {
    id: "shopping",
    label: "Shopping",
    icon: "bag",
    tag: "shopping",
  },
  {
    id: "markets",
    label: "Markets",
    icon: "store",
    tag: "markets",
  },
  {
    id: "daytrips",
    label: "Day trips",
    icon: "bus",
    tag: "day trips",
  },
  {
    id: "events",
    label: "Events",
    icon: "ticket",
    tag: "events",
  },
];

/** A custom category is stored as "tag:<name>" and matches items with that tag. */
export function categoryById(id: string): Category {
  const known = CATALOGUE.find((c) => c.id === id);
  if (known) return known;
  const name = id.replace(/^tag:/, "");
  return {
    id,
    label: name.charAt(0).toUpperCase() + name.slice(1),
    icon: "tag",
    tag: name.toLowerCase(),
  };
}

/**
 * The person's usual picks: what their last new trip was set up with, so the next new trip starts
 * with those ticked (new-trip flow, step 5, Mahlet 22 Dec). Falls back to DEFAULT_CATEGORIES.
 * Kept on this device for now; it can move to the account later without changing callers.
 */
const USUAL_KEY = "sj-usual-categories";
export function usualCategories(
  store: Pick<Storage, "getItem"> | null = typeof localStorage === "undefined"
    ? null
    : localStorage,
): string[] {
  try {
    const raw = store?.getItem(USUAL_KEY);
    const ids = raw ? (JSON.parse(raw) as unknown) : null;
    if (
      Array.isArray(ids) &&
      ids.length &&
      ids.every((x) => typeof x === "string")
    )
      return ids.slice(0, 12);
  } catch {
    // Bad or missing value: use the defaults.
  }
  return [...DEFAULT_CATEGORIES];
}
export function rememberUsualCategories(
  ids: string[],
  store: Pick<Storage, "setItem"> | null = typeof localStorage === "undefined"
    ? null
    : localStorage,
) {
  if (!ids.length) return;
  try {
    store?.setItem(USUAL_KEY, JSON.stringify(ids));
  } catch {
    // Storage full or blocked: nothing to remember.
  }
}

export function tripCategories(trip: {
  categories?: string[] | null;
}): Category[] {
  return (trip.categories?.length ? trip.categories : DEFAULT_CATEGORIES).map(
    categoryById,
  );
}

type Matchable = Pick<Item, "type" | "tags"> & { title?: string | null };

/**
 * Tag-based categories win over the item's kind, so a food stall tagged "markets" sits in Markets.
 * With no tag, a word in the title can place it ("Wat Pho temple" → Landmarks, "cooking class" →
 * Culture), but only into a category the trip has; otherwise the item's kind decides.
 */
export function itemCategory(item: Matchable, cats: Category[]): Category | null {
  const tags = (item.tags ?? []).map((t) => t.toLowerCase());
  const title = item.title ?? "";
  return (
    cats.find((c) => c.tag && tags.includes(c.tag)) ??
    (title ? cats.find((c) => c.keywords?.test(title)) : undefined) ??
    cats.find((c) => c.types?.includes(item.type)) ??
    null
  );
}

export function inCategory(
  item: Matchable,
  cat: Category,
  cats: Category[],
) {
  return itemCategory(item, cats)?.id === cat.id;
}

/** What to change on an item so it lands in a category: a tag for tag categories, else its kind. */
export function categoryPatch(
  item: Pick<Item, "type" | "tags">,
  cat: Category,
): Partial<Pick<Item, "type" | "tags">> {
  if (cat.tag) return { tags: [...new Set([...(item.tags ?? []), cat.tag])] };
  if (cat.types?.length) return { type: cat.types[0] };
  return {};
}

/** For the picker: picked categories first, in the order they were picked, then the rest in catalogue order. */
export function pickedFirst(
  all: Category[],
  picked: string[],
): { c: Category; on: boolean }[] {
  const byId = new Map(all.map((c) => [c.id, c]));
  const chosen = picked
    .map((id) => byId.get(id))
    .filter((c): c is Category => !!c);
  return [
    ...chosen.map((c) => ({ c, on: true })),
    ...all
      .filter((c) => !picked.includes(c.id))
      .map((c) => ({ c, on: false })),
  ];
}

/**
 * Categories to offer when saving into a trip (26 Dec mockup, frame 5): every one the trip was set
 * up with; a trip with none set up (or no trip yet) offers them all.
 */
export function saveCategories(
  trip: { categories?: string[] | null } | null,
): Category[] {
  return trip?.categories?.length
    ? trip.categories.map(categoryById)
    : CATALOGUE;
}

/**
 * What to change on an item to move it to another category: drops the tags of the trip's other
 * tag categories (so it leaves its old one), then applies categoryPatch.
 */
export function moveToCategory(
  item: Pick<Item, "type" | "tags">,
  cat: Category,
  cats: Category[],
): Partial<Pick<Item, "type" | "tags">> {
  const others = new Set(cats.filter((c) => c.tag && c.id !== cat.id).map((c) => c.tag));
  const tags = (item.tags ?? []).filter((t) => !others.has(t.toLowerCase()));
  const out: Partial<Pick<Item, "type" | "tags">> = { ...categoryPatch({ ...item, tags }, cat) };
  if (!out.tags && tags.length !== (item.tags ?? []).length) out.tags = tags;
  return out;
}
