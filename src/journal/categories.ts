/** Categories a trip is set up with (Mahlet, 22 Dec). Each one is a slanted panel. */
import type { Item, ItemType } from "./types";

export type Category = {
  id: string;
  label: string;
  icon: string;
  types?: ItemType[];
  tag?: string;
  /** One line on what goes in it, shown in the picker (Mahlet, 23 Dec). */
  blurb?: string;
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
    blurb: "Restaurants, cafés and dishes to try",
  },
  {
    id: "activities",
    label: "Activities",
    icon: "compass",
    types: ["activity"],
    blurb: "Tours, classes and things to do",
  },
  {
    id: "stays",
    label: "Stays",
    icon: "bed",
    types: ["stay"],
    blurb: "Hotels and places to sleep",
  },
  {
    id: "spots",
    label: "Spots",
    icon: "spots",
    types: ["place"],
    blurb: "Sights, views and photo spots",
  },
  {
    id: "nightlife",
    label: "Nightlife",
    icon: "moon",
    tag: "nightlife",
    blurb: "Bars, clubs and late shows",
  },
  {
    id: "nature",
    label: "Nature",
    icon: "trees",
    tag: "nature",
    blurb: "Hikes, parks and beaches",
  },
  {
    id: "shopping",
    label: "Shopping",
    icon: "bag",
    tag: "shopping",
    blurb: "Shops and things to bring home",
  },
  {
    id: "markets",
    label: "Markets",
    icon: "store",
    tag: "markets",
    blurb: "Food, night and flea markets",
  },
  {
    id: "daytrips",
    label: "Day trips",
    icon: "bus",
    tag: "day trips",
    blurb: "Places to visit out of town",
  },
  {
    id: "events",
    label: "Events",
    icon: "ticket",
    tag: "events",
    blurb: "Festivals, concerts and games",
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
    blurb: `Anything you tag ${name.toLowerCase()}`,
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

/** Tag-based categories win over the item's kind, so a food stall tagged "markets" sits in Markets. */
export function itemCategory(
  item: Pick<Item, "type" | "tags">,
  cats: Category[],
): Category | null {
  const tags = (item.tags ?? []).map((t) => t.toLowerCase());
  return (
    cats.find((c) => c.tag && tags.includes(c.tag)) ??
    cats.find((c) => c.types?.includes(item.type)) ??
    null
  );
}

export function inCategory(
  item: Pick<Item, "type" | "tags">,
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
