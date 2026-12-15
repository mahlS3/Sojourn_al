import { describe, expect, it } from "vitest";
import { groupNearby } from "../geo";
import { gapWords, legBetween } from "../trails";
import type { Trip } from "../types";

describe("stops close together", () => {
  it("groups nearby stops and leaves far ones out", () => {
    const s = [
      { id: "wat-pho", lat: 13.7465, lng: 100.4927 },
      { id: "grand-palace", lat: 13.75, lng: 100.4913 },
      { id: "wat-arun", lat: 13.7437, lng: 100.4889 },
      { id: "chatuchak", lat: 13.7999, lng: 100.5503 },
    ];
    const g = groupNearby(s);
    expect(g).toHaveLength(1);
    expect(g[0].stops.map((x) => x.id).sort()).toEqual(["grand-palace", "wat-arun", "wat-pho"]);
    expect(g[0].walkM).toBeGreaterThan(300);
    expect(g[0].walkM).toBeLessThan(2000);
  });
});

describe("between places on a trail", () => {
  const trip = (startDate: string, endDate: string, lat: number, lng: number) =>
    ({ startDate, endDate, destination: { name: "", lat, lng, country: null, countryCode: null } }) as unknown as Trip;
  it("gives distance and the gap in days", () => {
    const tokyo = trip("2027-04-01", "2027-04-05", 35.68, 139.69);
    const kyoto = trip("2027-04-06", "2027-04-09", 35.01, 135.77);
    const leg = legBetween(tokyo, kyoto);
    expect(leg.km).toBeGreaterThan(350);
    expect(leg.km).toBeLessThan(400);
    expect(gapWords(leg.gapDays)).toBe("next day");
    expect(gapWords(legBetween(tokyo, trip("2027-04-05", "2027-04-07", 0, 0)).gapDays)).toBe("same day");
    expect(gapWords(legBetween(tokyo, trip("2027-04-09", "2027-04-10", 0, 0)).gapDays)).toBe("3 free days between");
    expect(gapWords(legBetween(tokyo, trip("2027-04-03", "2027-04-10", 0, 0)).gapDays)).toBe("dates overlap by 2 days");
  });
});
