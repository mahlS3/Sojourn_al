import { describe, expect, it } from "vitest";
import { isInstagramUrl, placeFromCaption, savedName, siteLabel } from "../caption-place";
import { categoryById, itemCategory, moveToCategory, tripCategories } from "../categories";

describe("placeFromCaption", () => {
  it("reads a pinned place", () => {
    expect(
      placeFromCaption({
        title: "bkk.eats on Instagram",
        description: "Santas climbing the wall 🎅\n📍 Warehouse 30, Charoen Krung 30\n#bangkok #artspace",
      }),
    ).toBe("Warehouse 30, Charoen Krung 30");
  });

  it("decodes Instagram's emoji codes and skips the account title", () => {
    expect(
      placeFromCaption({
        title: 'STAY HUNAN on Instagram: "Would you dare? &amp;#x1f4cd; Zhangjiajie Grand Canyon, Hunan, China Forget ordinary sightseeing"',
        description: '1,204 likes, 33 comments - stayhunan on December 1, 2026: "Would you dare"',
      }),
    ).toBe("Zhangjiajie Grand Canyon, Hunan, China");
  });

  it("reads 'at X' and Location lines", () => {
    expect(placeFromCaption({ description: "Best pastel de nata at Manteigaria in Chiado" })).toBe("Manteigaria");
    expect(placeFromCaption({ description: "Golden hour\nLocation: Wat Arun\n#temples" })).toBe("Wat Arun");
  });

  it("falls back to a capital or country named in the text", () => {
    expect(placeFromCaption({ description: "three perfect days, bangkok was a dream. Thailand forever" })).toBe("Thailand");
    expect(placeFromCaption({ description: "Weekend wander around Lisbon 🇵🇹 with friends" })).toBe("Lisbon, Portugal");
    expect(placeFromCaption({ description: "South Korea has the best cafés" })).toBe("South Korea");
  });

  it("falls back to a hashtag that spells a place", () => {
    expect(placeFromCaption({ description: "so good 😍 #kualalumpur #foodie" })).toBe("Kuala Lumpur, Malaysia");
  });

  it("reads the note when there is no caption", () => {
    expect(placeFromCaption({ note: "📍 Jay Fai, Bangkok" })).toBe("Jay Fai, Bangkok");
  });

  it("returns null when nothing looks like a place", () => {
    expect(placeFromCaption({ description: "my morning routine, so cozy" })).toBeNull();
    expect(placeFromCaption({ title: "Reel by someone on Instagram", description: null })).toBeNull();
    expect(placeFromCaption({})).toBeNull();
    // Words that are also place names don't count on their own.
    expect(placeFromCaption({ description: "Jordan made the best coffee" })).toBeNull();
  });
});

describe("links", () => {
  it("knows Instagram links", () => {
    expect(isInstagramUrl("https://www.instagram.com/p/abc/")).toBe(true);
    expect(isInstagramUrl("https://instagr.am/p/abc")).toBe(true);
    expect(isInstagramUrl("https://www.tiktok.com/@a/video/1")).toBe(false);
    expect(isInstagramUrl("not a link")).toBe(false);
    expect(isInstagramUrl(null)).toBe(false);
  });
  it("names the site", () => {
    expect(siteLabel("https://www.tiktok.com/@a/video/1")).toBe("tiktok.com");
    expect(siteLabel("https://maps.app.goo.gl/x", "Google Maps")).toBe("Google Maps");
  });
});

describe("moveToCategory", () => {
  const cats = tripCategories({ categories: ["food", "spots", "nightlife", "markets"] });
  it("moves a tagged item to a kind category and drops the old tag", () => {
    const item = { type: "food" as const, tags: ["nightlife", "hidden gem"] };
    const next = { ...item, ...moveToCategory(item, categoryById("spots"), cats) };
    expect(next.tags).toEqual(["hidden gem"]);
    expect(itemCategory(next, cats)?.id).toBe("spots");
  });
  it("moves between tag categories", () => {
    const item = { type: "food" as const, tags: ["markets"] };
    const next = { ...item, ...moveToCategory(item, categoryById("nightlife"), cats) };
    expect(next.tags).toEqual(["nightlife"]);
    expect(itemCategory(next, cats)?.id).toBe("nightlife");
  });
  it("sorts an unsorted item", () => {
    const item = { type: "link" as const, tags: [] };
    expect(itemCategory({ ...item, ...moveToCategory(item, categoryById("food"), cats) }, cats)?.id).toBe("food");
  });
});

describe("savedName", () => {
  const post = {
    title: "bkk.eats on Instagram",
    url: "https://www.instagram.com/p/x/",
    note: "",
    preview: { title: "bkk.eats on Instagram", description: "📍 Warehouse 30, Charoen Krung 30" },
  };
  it("prefers the pinned place", () => {
    expect(savedName(post, "Warehouse 30")).toMatchObject({ name: "Warehouse 30", from: "place" });
  });
  it("uses the caption's place for a saved post", () => {
    expect(savedName(post)).toEqual({ name: "Warehouse 30, Charoen Krung 30", from: "caption", captionPlace: "Warehouse 30, Charoen Krung 30" });
  });
  it("keeps a typed idea's own words", () => {
    expect(savedName({ title: "Dinner in Kyoto", url: null, note: "", preview: null })).toMatchObject({ name: "Dinner in Kyoto", from: "title" });
  });
});
