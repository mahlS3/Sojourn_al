import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";
import { countryByCode, countryForZone } from "../countries";
import { db } from "../db";
import { createTrail, setTripTrail, startTrip, trailStops } from "../trails";

vi.stubGlobal("fetch", vi.fn(async () => new Response("offline", { status: 503 })));

describe("country facts", () => {
  it("knows each country's main time zone and currency", () => {
    expect(countryByCode("ET")).toMatchObject({ currency: "ETB", zone: "Africa/Addis_Ababa", calling: "+251" });
    expect(countryByCode("PT")?.zone).toBe("Europe/Lisbon");
    expect(countryForZone("Asia/Bangkok")?.code).toBe("TH");
  });
});

describe("trails", () => {
  it("start a bucket list from a country, filled in from its facts", async () => {
    const trip = await startTrip({ countryCode: "JP", place: "Kyoto" });
    expect(trip.timeZone).toBe("Asia/Tokyo");
    expect(trip.currency).toBe("JPY");
    expect(trip.destination?.countryCode).toBe("JP");
    expect(trip.startDate).toBe("");
  });

  it("collect bucket lists in order, and let one leave", async () => {
    const trail = await createTrail("TEST Silk Road");
    const a = await startTrip({ countryCode: "UZ", place: "Samarkand", trailId: trail.id });
    const b = await startTrip({ countryCode: "CN", place: "Kashgar", trailId: trail.id });
    const loose = await startTrip({ countryCode: "TR", place: "Istanbul" });
    await setTripTrail(loose.id, trail.id);
    const stops = trailStops(await db().trips.toArray(), trail.id);
    expect(stops.map((t) => t.id)).toEqual([a.id, b.id, loose.id]);
    await setTripTrail(b.id, null);
    expect(trailStops(await db().trips.toArray(), trail.id).map((t) => t.id)).toEqual([a.id, loose.id]);
  });
});
