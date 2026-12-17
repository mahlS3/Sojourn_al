import { describe, expect, it } from "vitest";
import { clusterSpots, nearbySpots, orderByNearness } from "../geo";
import { spendSummary } from "../money";
import { buildPackingList } from "../packing";
import { routeSpan, routeTrips } from "../routes";
import { guessPlace, ideasFromText } from "../text-ideas";
import type { Cost, Trip } from "../types";

const lisbon = [
  { id: "a", name: "Belém Tower", lat: 38.6916, lng: -9.216 },
  { id: "b", name: "Jerónimos", lat: 38.6979, lng: -9.2068 },
  { id: "c", name: "Alfama", lat: 38.7118, lng: -9.1302 },
];
const porto = [{ id: "d", name: "Livraria Lello", lat: 41.1469, lng: -8.6149 }];

describe("map clusters", () => {
  it("groups one city's saves at world zoom and splits them when zoomed in", () => {
    const world = clusterSpots([...lisbon, ...porto], 4);
    expect(world.length).toBe(2);
    expect(world.find((c) => c.spots.length === 3)).toBeTruthy();
    expect(clusterSpots(lisbon, 15).length).toBe(3);
  });
});

describe("nearby nudge", () => {
  it("finds saved spots within the radius, nearest first", () => {
    const near = nearbySpots(lisbon, { lat: 38.693, lng: -9.214 }, 500);
    expect(near.map((n) => n.spot.id)).toEqual(["a"]);
    expect(nearbySpots(lisbon, { lat: 41, lng: -8 }, 500)).toEqual([]);
  });
  it("orders stops so neighbours sit together", () => {
    const out = orderByNearness([lisbon[0], lisbon[2], lisbon[1]]);
    expect(out.map((s) => s.id)).toEqual(["a", "b", "c"]);
  });
});

describe("money", () => {
  const cost = (actualAmount: number, currency: string, rateToTrip: number | null, category = "food"): Cost =>
    ({ id: Math.random() + "", tripId: "t", dayId: null, itemId: null, payerId: "me", plannedAmount: null, actualAmount, currency, note: "", rateToTrip, category, createdAt: 0, updatedAt: 0, version: 1 }) as Cost;
  it("converts to the trip currency and leaves unrated costs out", () => {
    const s = spendSummary({ currency: "EUR", budget: 100 }, [cost(10, "EUR", null), cost(20, "USD", 0.9, "stay"), cost(5, "GBP", null)]);
    expect(s.spent).toBe(28);
    expect(s.left).toBe(72);
    expect(s.unconverted).toBe(1);
    expect(s.byCategory.stay).toBe(18);
  });
});

describe("packing", () => {
  it("adds items from the weather and saved ideas", () => {
    let n = 0;
    const list = buildPackingList(
      { nights: 5, weather: { maxC: 31, minC: 22, rainyDays: 3 }, kinds: ["activity"], notes: ["Snorkel trip", "Wat Pho temple"] },
      () => String(n++),
    );
    const labels = list.map((p) => p.label);
    expect(labels).toContain("Sun cream and sunglasses");
    expect(labels).toContain("Rain jacket or umbrella");
    expect(labels).toContain("Swimwear");
    expect(labels).toContain("Something that covers shoulders and knees");
    expect(labels).not.toContain("Warm jacket");
  });
});

describe("routes", () => {
  const trip = (id: string, routeOrder: number | null, startDate = "", endDate = "") =>
    ({ id, title: id, startDate, endDate, routeId: routeOrder ? "r" : null, routeOrder }) as Trip;
  it("keeps trips in route order and spans the dated ones", () => {
    const list = routeTrips([trip("porto", 2, "2027-05-05", "2027-05-08"), trip("lisbon", 1, "2027-05-01", "2027-05-04"), trip("other", null)], "r");
    expect(list.map((t) => t.id)).toEqual(["lisbon", "porto"]);
    expect(routeSpan(list)).toEqual({ start: "2027-05-01", end: "2027-05-08" });
  });
});

describe("pasted text", () => {
  it("splits a pasted list into ideas", () => {
    expect(ideasFromText("1. Time Out Market\n2) Pastéis de Belém\n- LX Factory\n")).toEqual(["Time Out Market", "Pastéis de Belém", "LX Factory"]);
    expect(ideasFromText("just one line")).toEqual([]);
  });
  it("reads a place from a caption", () => {
    expect(guessPlace("Reel by someone", "Sunset views 🌅\n📍 Miradouro da Senhora do Monte, Lisbon\n#lisbon")).toBe("Miradouro da Senhora do Monte, Lisbon");
    expect(guessPlace("Best pastel de nata at Manteigaria in Chiado", null)).toBe("Manteigaria");
    expect(guessPlace("my morning routine", "so cozy")).toBeNull();
  });
});

describe("social captions", () => {
  it("turns emoji codes back into emoji and reads the place", async () => {
    const { tidyPreviewText } = await import("../link-text");
    const t = tidyPreviewText(
      'STAY HUNAN on Instagram: "Would you dare to try this in China? &amp;#x1f631; &amp;#x1f4cd; Zhangjiajie Grand Canyon, Hunan, China Forget ordinary sightseeing &amp;#x2014; imagine flying"',
      "1,204 likes, 33 comments - stayhunan on December 1, 2026: \"Would you dare\"",
    );
    expect(t.title).toBe("STAY HUNAN on Instagram");
    expect(t.description).toContain("📍 Zhangjiajie");
    expect(guessPlace(t.title, t.description)).toBe("Zhangjiajie Grand Canyon, Hunan, China");
  });
});
