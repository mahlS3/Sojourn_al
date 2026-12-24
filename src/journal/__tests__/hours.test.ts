import { describe, expect, it } from "vitest";
import { checkVisit, daySpans, parseHours, weekRows } from "../hours";
import { nameScore, pickDetails } from "@/lib/osm-details";

describe("opening hours", () => {
  it("reads a day's hours and the week", async () => {
    const oh = (await parseHours("Mo-Fr 10:00-17:00; Sa 10:00-14:00"))!;
    expect(daySpans(oh, "2026-10-05")).toEqual([{ from: "10:00", to: "17:00" }]); // a Monday
    const w = weekRows(oh, "2026-10-05");
    expect(w[0]).toEqual({ day: "Mon", text: "10:00 – 17:00", isDay: true });
    expect(w[5].text).toBe("10:00 – 14:00");
    expect(w[6].text).toBe("Closed");
  });
  it("warns when a stop is planned after closing, and suggests a time", async () => {
    const oh = (await parseHours("Mo-Su 10:00-17:00"))!;
    const v = checkVisit(oh, "2026-10-05", "19:00");
    expect(v.state).toBe("closed");
    if (v.state === "closed") {
      expect(v.closesAt).toBe("17:00");
      expect(v.suggest).toBe("15:00");
    }
    expect(checkVisit(oh, "2026-10-05", "12:30")).toMatchObject({ state: "open", until: "17:00" });
    expect(checkVisit(oh, "2026-10-05", "08:00")).toMatchObject({ state: "closed", reason: "before", suggest: "10:00" });
  });
  it("knows a closed day", async () => {
    const oh = (await parseHours("Tu-Su 09:00-18:00"))!;
    expect(checkVisit(oh, "2026-10-05", "11:00")).toMatchObject({ state: "closed", reason: "closed_day" });
  });
  it("gives up quietly on hours it can't read", async () => {
    expect(await parseHours("ask the owner, maybe")).toBeNull();
  });
});

describe("matching a saved place to the map", () => {
  it("prefers a close name over a nearer place", () => {
    expect(nameScore("Jim Thompson House", "Jim Thompson House Museum")).toBe(1);
    const d = pickDetails("Jim Thompson House", 13.749, 100.528, [
      { type: "node", id: 1, lat: 13.749, lon: 100.528, tags: { name: "7-Eleven", opening_hours: "24/7" } },
      { type: "way", id: 2, center: { lat: 13.7493, lon: 100.5283 }, tags: { name: "Jim Thompson House", opening_hours: "Mo-Su 10:00-17:00", website: "jimthompsonhouse.org", phone: "+66 2 216 7368" } },
    ]);
    expect(d).toMatchObject({ hours: "Mo-Su 10:00-17:00", website: "https://jimthompsonhouse.org/", phone: "+66 2 216 7368", osm: { type: "way", id: 2 } });
  });
  it("finds nothing when no name matches and nothing is close", () => {
    expect(pickDetails("Rooftop at Tichuca", 13.7, 100.5, [{ type: "node", id: 3, lat: 13.71, lon: 100.51, tags: { name: "Bank" } }])).toBeNull();
  });
});
