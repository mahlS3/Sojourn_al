import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";
import { resolveCaptureTime } from "../capture-time";
import { db, patch } from "../db";
import { addItem, createTrip, isBucketList, setTripDates } from "../trip";

vi.stubGlobal("fetch", vi.fn(async () => new Response("offline", { status: 503 })));

describe("bucket-list trips", () => {
  it("start with no dates and no days", async () => {
    const trip = await createTrip({ title: "Lisbon", startDate: "", endDate: "", timeZone: "Europe/Lisbon" });
    expect(isBucketList(trip)).toBe(true);
    expect(await db().days.where("tripId").equals(trip.id).count()).toBe(0);
  });

  it("move ideas with a rough day onto the real days once dates are added", async () => {
    const trip = await createTrip({ title: "Kyoto", startDate: "", endDate: "", timeZone: "Asia/Tokyo" });
    const temple = await addItem(trip.id, null, { title: "Fushimi Inari at dawn", type: "activity" });
    const ramen = await addItem(trip.id, null, { title: "Ramen alley", type: "food" });
    const someday = await addItem(trip.id, null, { title: "Tea ceremony", type: "activity" });
    await patch("items", temple.id, { roughDay: 1 });
    await patch("items", ramen.id, { roughDay: 2 });

    const next = await setTripDates(trip, "2027-04-01", "2027-04-05");
    expect(next && isBucketList(next)).toBe(false);
    const days = (await db().days.where("tripId").equals(trip.id).toArray()).sort((a, b) => a.date.localeCompare(b.date));
    expect(days).toHaveLength(5);
    expect((await db().items.get(temple.id))!.dayId).toBe(days[0].id);
    expect((await db().items.get(ramen.id))!.dayId).toBe(days[1].id);
    expect((await db().items.get(ramen.id))!.status).toBe("planned");
    expect((await db().items.get(someday.id))!.dayId).toBeNull();
  });

  it("reads a screenshot's time without trip dates", () => {
    const r = resolveCaptureTime({
      exif: null,
      fileName: "IMG_1234.PNG",
      lastModified: Date.UTC(2026, 11, 1),
      trip: { timeZone: "Europe/Lisbon", homeTimeZone: null, startDate: "", endDate: "" },
      cameraClock: "trip",
    });
    expect(r.date).toBeNull();
  });
});
