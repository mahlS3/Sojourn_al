import { describe, expect, it } from "vitest";
import {
  CATALOGUE,
  categoryById,
  categoryPatch,
  inCategory,
  itemCategory,
  pickedFirst,
  saveCategories,
  tripCategories,
} from "../categories";
import { ideasPile, filterPile, pileChips } from "../ideas";
import type { Item } from "../types";

const it_ = (title: string, type: Item["type"] = "place", tags: string[] = []) => ({ title, type, tags });

describe("Landmarks and Culture (26 Dec)", () => {
  it("are offered, with a one-line description, and Museums is not", () => {
    const ids = CATALOGUE.map((c) => c.id);
    expect(ids).toContain("landmarks");
    expect(ids).toContain("culture");
    expect(ids).not.toContain("museums");
    expect(categoryById("landmarks")).toMatchObject({ label: "Landmarks", icon: "bank", description: "Museums, temples, historic places" });
    expect(categoryById("culture")).toMatchObject({ label: "Culture", icon: "mask" });
    expect(categoryById("culture").description).toMatch(/classes/);
    expect(CATALOGUE.filter((c) => c.description).map((c) => c.id)).toEqual(["landmarks", "culture"]);
  });

  it("puts temples, museums and historic places in Landmarks when the trip has it", () => {
    const cats = tripCategories({ categories: ["food", "spots", "landmarks", "culture"] });
    expect(itemCategory(it_("Wat Pho temple"), cats)?.id).toBe("landmarks");
    expect(itemCategory(it_("National Museum of China"), cats)?.id).toBe("landmarks");
    expect(itemCategory(it_("Historic old town walk", "activity"), cats)?.id).toBe("landmarks");
    expect(itemCategory(it_("Sunset viewpoint"), cats)?.id).toBe("spots");
  });

  it("puts classes and workshops in Culture", () => {
    const cats = tripCategories({ categories: ["food", "activities", "culture"] });
    expect(itemCategory(it_("Dumpling class in Xi'an", "activity"), cats)?.id).toBe("culture");
    expect(itemCategory(it_("Pottery workshop", "activity"), cats)?.id).toBe("culture");
    expect(itemCategory(it_("Muay Thai lessons", "activity"), cats)?.id).toBe("culture");
    expect(itemCategory(it_("Night kayak", "activity"), cats)?.id).toBe("activities");
  });

  it("keeps old behaviour when the trip doesn't have them, and tags still win", () => {
    const cats = tripCategories({});
    expect(itemCategory(it_("Wat Pho temple"), cats)?.id).toBe("spots");
    const withMarkets = tripCategories({ categories: ["markets", "landmarks"] });
    expect(itemCategory(it_("Temple night market", "place", ["markets"]), withMarkets)?.id).toBe("markets");
    expect(inCategory(it_("Forbidden City palace"), categoryById("landmarks"), withMarkets)).toBe(true);
  });

  it("saving into Landmarks tags the item", () => {
    expect(categoryPatch({ type: "place", tags: [] }, categoryById("landmarks"))).toEqual({ tags: ["landmarks"] });
  });
});

describe("picker and save drawer", () => {
  it("lists picked first in pick order, then everything else", () => {
    const out = pickedFirst(CATALOGUE, ["nature", "food", "tag:surf"]);
    expect(out.slice(0, 2).map((x) => [x.c.id, x.on])).toEqual([["nature", true], ["food", true]]);
    expect(out).toHaveLength(CATALOGUE.length);
    expect(out.filter((x) => x.on)).toHaveLength(2);
  });

  it("offers a trip's picks, or every category when none are picked", () => {
    expect(saveCategories({ categories: ["food", "landmarks"] }).map((c) => c.id)).toEqual(["food", "landmarks"]);
    expect(saveCategories({ categories: [] })).toBe(CATALOGUE);
    expect(saveCategories(null)).toBe(CATALOGUE);
  });
});

describe("bucket list as one pile", () => {
  const base = { tripId: "t", dayId: null, startTime: null, endTime: null, hardTime: false, hardTimeChecked: false, status: "idea", placeId: null, note: "", url: null, preview: null, createdBy: "me", updatedAt: 0 } as const;
  const mk = (id: string, title: string, type: Item["type"], createdAt: number, extra: Partial<Item> = {}) =>
    ({ ...base, id, title, type, createdAt, ...extra }) as unknown as Item;
  const cats = tripCategories({ categories: ["food", "landmarks", "culture", "nature"] });
  const items = [
    mk("a", "Great Wall at Mutianyu", "place", 1, { tags: ["landmarks"] }),
    mk("b", "Dumpling class in Xi'an", "activity", 2),
    mk("c", "Peking duck at Siji Minfu", "food", 3, { roughDay: 2 }),
    mk("d", "Old note", "note", 4, { deleted: 1 }),
  ];

  it("has every idea, newest first, days or not, deleted left out", () => {
    const pile = ideasPile(items, cats);
    expect(pile.map((e) => e.item.id)).toEqual(["c", "b", "a"]);
    expect(pile.map((e) => e.cat?.id)).toEqual(["food", "culture", "landmarks"]);
  });

  it("filters by category and counts All", () => {
    const pile = ideasPile(items, cats);
    expect(filterPile(pile, "culture").map((e) => e.item.id)).toEqual(["b"]);
    expect(filterPile(pile, null)).toHaveLength(3);
    expect(pileChips(pile, cats).map((c) => c.label)).toEqual(["All 3", "Food", "Landmarks", "Culture", "Nature"]);
  });
});
