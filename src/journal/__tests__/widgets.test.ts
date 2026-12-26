import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { db } from "../db";
import { captureMessage, captureRouteFrom, saveQuickCapture } from "../quick-capture";
import { createTrip } from "../trip";
import {
  addWidget,
  countdown,
  nextStop,
  photoOfTheDay,
  pickCaptureTrip,
  readWidgets,
  removeWidget,
  zoneDiffLabel,
} from "../widgets";

describe("countdown widget", () => {
  const trip = { startDate: "2026-12-20", endDate: "2026-12-28" };
  it("counts the days to go", () => {
    expect(countdown(trip, "2026-12-06", "Bangkok")).toEqual({ big: "14", line: "days to Bangkok" });
    expect(countdown(trip, "2026-12-19", "Bangkok").line).toBe("day to Bangkok");
  });
  it("shows Day N of M during the trip", () => {
    expect(countdown(trip, "2026-12-20", "Bangkok")).toEqual({ big: "1", line: "Day 1 of 9 in Bangkok" });
    expect(countdown(trip, "2026-12-28", "Bangkok").line).toBe("Day 9 of 9 in Bangkok");
  });
  it("handles no dates and a finished trip", () => {
    expect(countdown({ startDate: "", endDate: "" }, "2026-12-06", "China").line).toBe("No dates for China yet");
    expect(countdown(trip, "2027-01-02", "Bangkok").line).toBe("days in Bangkok, all done");
  });
});

describe("local time", () => {
  it("says how far ahead the trip is", () => {
    const t = Date.UTC(2026, 11, 26, 12);
    expect(zoneDiffLabel("Asia/Bangkok", "Europe/London", t)).toBe("7 h ahead of you");
    expect(zoneDiffLabel("Asia/Kolkata", "Asia/Bangkok", t)).toBe("1.5 h behind you");
    expect(zoneDiffLabel("UTC", "UTC", t)).toBe("Same time as you");
  });
});

describe("next up", () => {
  const days = [
    { id: "d1", date: "2026-12-02" },
    { id: "d2", date: "2026-12-03" },
  ];
  const item = (id: string, dayId: string, startTime: string | null, status = "planned") =>
    ({ id, dayId, startTime, status, title: id }) as Parameters<typeof nextStop>[1][number];
  const items = [item("a", "d1", "09:00"), item("b", "d1", "15:00"), item("c", "d2", "10:00"), item("x", "d1", "16:00", "skipped")];
  it("picks the next stop still to come today", () => {
    expect(nextStop(days, items, "2026-12-02", "12:00")?.item.id).toBe("b");
  });
  it("moves to the next day once today is done", () => {
    expect(nextStop(days, items, "2026-12-02", "17:00")).toEqual({ item: items[2], date: "2026-12-03" });
  });
  it("before the trip, the first stop", () => {
    expect(nextStop(days, items, "2026-11-20", "12:00")?.item.id).toBe("a");
    expect(nextStop(days, items, "2026-12-10", "12:00")).toBeNull();
  });
});

describe("photo of the day", () => {
  it("stays the same all day and prefers starred photos", () => {
    const photos = [{ id: "p1" }, { id: "p2", starred: true }, { id: "p3" }];
    expect(photoOfTheDay(photos, "2026-12-02")?.id).toBe("p2");
    const plain = [{ id: "p1" }, { id: "p2" }, { id: "p3" }];
    expect(photoOfTheDay(plain, "2026-12-02")).toBe(photoOfTheDay(plain, "2026-12-02"));
    expect(photoOfTheDay([], "2026-12-02")).toBeNull();
  });
});

describe("home widgets store", () => {
  it("adds a kind once per trip and removes it", async () => {
    const a = await addWidget("trip-1", "countdown");
    const again = await addWidget("trip-1", "countdown");
    expect(again.id).toBe(a.id);
    await addWidget("trip-1", "localtime");
    expect((await readWidgets()).map((w) => w.kind)).toEqual(["countdown", "localtime"]);
    await removeWidget(a.id);
    expect((await readWidgets()).map((w) => w.kind)).toEqual(["localtime"]);
  });
});

describe("quick capture", () => {
  it("turns a shortcut address into the app route", () => {
    expect(captureRouteFrom("/app/capture", "?mode=photo")).toBe("capture/photo");
    expect(captureRouteFrom("/app/capture/", "?mode=bogus")).toBe("capture/note");
    expect(captureRouteFrom("/app", "?mode=note")).toBeNull();
  });

  it("picks the trip happening now, else the latest one", () => {
    const now = Date.UTC(2026, 11, 2, 10);
    const trips = [
      { id: "old", startDate: "2026-10-01", endDate: "2026-10-05", timeZone: "UTC", updatedAt: 9 },
      { id: "on", startDate: "2026-12-01", endDate: "2026-12-05", timeZone: "Asia/Bangkok", updatedAt: 1 },
      { id: "bucket", startDate: "", endDate: "", timeZone: "UTC", updatedAt: 5 },
    ];
    expect(pickCaptureTrip(trips, now)).toEqual({ trip: trips[1], today: "2026-12-02", happening: true });
    expect(pickCaptureTrip(trips.filter((t) => t.id !== "on"), now)?.trip.id).toBe("old");
    expect(pickCaptureTrip([], now)).toBeNull();
  });

  it("saves a note under today with the local time and pins it", async () => {
    const trip = await createTrip({ title: "Bangkok", startDate: "2026-12-01", endDate: "2026-12-05", timeZone: "Asia/Bangkok" });
    const now = Date.UTC(2026, 11, 2, 10, 27); // 17:27 in Bangkok
    const r = await saveQuickCapture({ trip, text: "Santas climbing the wall", where: { lat: 13.72, lng: 100.51 }, now });
    expect(r).toEqual({ tripId: trip.id, date: "2026-12-02", time: "17:27", pinned: true });
    const items = await db().items.where("tripId").equals(trip.id).toArray();
    const day = await db().days.where("[tripId+date]").equals([trip.id, "2026-12-02"]).first();
    expect(items[0]).toMatchObject({ title: "Santas climbing the wall", type: "note", dayId: day!.id, startTime: "17:27" });
    const place = await db().places.get(items[0].placeId!);
    expect(place).toMatchObject({ lat: 13.72, lng: 100.51 });
    expect(captureMessage(r, "Bangkok")).toEqual({ title: "Saved under today", line: "Wed 2 Dec · 17:27 Bangkok time · pinned" });
  });
});
