import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { db, save, uuid } from "../db";
import { buildSnapshot, cleanSnapshot } from "../share-link";
import { saveBooking } from "../bookings";
import { createTrip, addItem } from "../trip";

describe("shared trip link", () => {
  beforeEach(async () => {
    await db().delete();
    await db().open();
  });

  it("leaves out bookings, private stops, private photos and notes", async () => {
    const trip = await createTrip({ title: "TEST Lisbon", startDate: "2027-03-01", endDate: "2027-03-02", timeZone: "Europe/Lisbon", currency: "EUR" });
    const [day] = await db().days.where("tripId").equals(trip.id).sortBy("date");
    await addItem(trip.id, day.id, { title: "Tram 28", type: "activity", note: "go early" });
    await addItem(trip.id, day.id, { title: "Secret bar", type: "food", private: true });
    await saveBooking(trip, { kind: "flight", ref: "ABC123", provider: "TP 1", from: "ADD", to: "LIS", date: "2027-03-01", endDate: null, endTime: null, startTime: "08:00", price: 400, currency: "EUR" });
    const base = { tripId: trip.id, ownerId: "me", kind: "photo" as const, fileName: "a.jpg", mime: "image/jpeg", width: 10, height: 10, hash: null, capturedLocal: null, capturedDate: null, hasTime: false, captureSource: "none" as const, needsCheck: false, suggestion: null, tzOffset: null, lat: null, lng: null, placeId: null, dayId: day.id, starred: false, deviceOnly: false, visibility: "private" as const };
    await save("media", { ...base, id: uuid(), upload: "done" });
    await save("media", { ...base, id: uuid(), upload: "done", private: true });
    await save("media", { ...base, id: uuid(), upload: "waiting" });

    const live = (await db().trips.get(trip.id))!;
    const s = await buildSnapshot(live);
    expect(s.items.map((i) => i.title)).toEqual(["Tram 28"]);
    expect(s.items[0].note).toBeNull();
    expect(s.photos).toHaveLength(1);
    expect(JSON.stringify(s)).not.toContain("ABC123");

    const withNotes = await buildSnapshot(live, { photos: false, dayWords: true, stopNotes: true });
    expect(withNotes.items[0].note).toBe("go early");
    expect(withNotes.photos).toHaveLength(0);
  });

  it("cleans what a phone sends", () => {
    expect(cleanSnapshot({ v: 2 })).toBeNull();
    const s = cleanSnapshot({
      v: 1, title: "T", destination: null, country: null, startDate: "", endDate: "", bucket: true, builtAt: 1,
      days: [], photos: [],
      items: [{ id: "a", dayId: null, type: "link", title: "x", startTime: null, note: null, url: "javascript:alert(1)", place: null, done: false, photoIds: [] }],
    });
    expect(s?.items[0].url).toBeNull();
  });
});
