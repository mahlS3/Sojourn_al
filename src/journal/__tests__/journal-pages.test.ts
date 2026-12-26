import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";
import { db, patch } from "../db";
import {
  LAYOUTS,
  TEMPLATES,
  clearBox,
  layoutById,
  pageFor,
  pageKey,
  putPhoto,
  savePage,
  switchLayout,
} from "../journal-pages";
import { createTrip } from "../trip";

vi.stubGlobal("fetch", vi.fn(async () => new Response("offline", { status: 503 })));

describe("journal page layouts", () => {
  it("name every photo box in the grid areas, plus one caption line", () => {
    expect(LAYOUTS).toHaveLength(4);
    for (const l of LAYOUTS) {
      const names = new Set(l.areas.replace(/"/g, " ").split(/\s+/).filter(Boolean));
      expect([...names].sort()).toEqual([...l.boxes, "t"].sort());
    }
    for (const t of TEMPLATES) expect(layoutById(t.layout).id).toBe(t.layout);
  });

  it("starts a page in the trip's template layout", () => {
    expect(pageFor({}, "trip")).toEqual({ layout: "review", photos: {}, caption: "" });
    expect(pageFor({ journalTemplate: "squares" }, pageKey(null)).layout).toBe("squares");
    expect(pageKey("day-1")).toBe("day-1");
  });

  it("keeps a photo in one box per page", () => {
    let p = pageFor({}, "trip");
    p = putPhoto(p, "a", "m1");
    p = putPhoto(p, "b", "m2");
    p = putPhoto(p, "c", "m1");
    expect(p.photos).toEqual({ b: "m2", c: "m1" });
    expect(clearBox(p, "b").photos).toEqual({ c: "m1" });
  });

  it("carries photos over in order when the layout changes", () => {
    const p = { layout: "review", photos: { a: "m1", c: "m3", f: "m6" }, caption: "x" };
    const daily = switchLayout(p, "daily");
    expect(daily).toEqual({ layout: "daily", photos: { a: "m1", b: "m3", c: "m6" }, caption: "x" });
    expect(switchLayout(daily, "squares").photos).toEqual({ a: "m1", b: "m3", c: "m6" });
  });

  it("saves pages on the trip without losing the others", async () => {
    const trip = await createTrip({ title: "Bangkok", startDate: "2026-12-01", endDate: "2026-12-03", timeZone: "Asia/Bangkok" });
    await patch("trips", trip.id, { journalTemplate: "daily" });
    await Promise.all([
      savePage(trip.id, "trip", { layout: "review", photos: { a: "m1" }, caption: "" }),
      savePage(trip.id, "day-2", { layout: "daily", photos: {}, caption: "The river" }),
    ]);
    const saved = (await db().trips.get(trip.id))!;
    expect(saved.journalTemplate).toBe("daily");
    expect(Object.keys(saved.journalPages ?? {}).sort()).toEqual(["day-2", "trip"]);
    expect(pageFor(saved, "day-2").caption).toBe("The river");
  });
});
