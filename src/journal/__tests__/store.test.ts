import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";
import { capturePaste } from "../capture";
import { db, patch, remove } from "../db";
import { exportJson } from "../export";
import { loadBangkokTestTrip } from "../trip";

vi.stubGlobal("fetch", vi.fn(async () => new Response("offline", { status: 503 })));

describe("on-device store and the Bangkok test trip", () => {
  it("loads ten days with the plan, hard times and the pinned note", async () => {
    const trip = await loadBangkokTestTrip();
    const d = db();
    const days = (await d.days.where("tripId").equals(trip.id).toArray()).sort((a, b) => a.date.localeCompare(b.date));
    expect(days).toHaveLength(10);
    expect(days[0].date).toBe("2026-12-01");
    expect(days[9].date).toBe("2026-12-10");

    const items = await d.items.where("tripId").equals(trip.id).toArray();
    const cruise = items.find((i) => i.title === "Smile Riverside cruise")!;
    expect(cruise.status).toBe("needs_confirming");
    expect(cruise.hardTime).toBe(true);
    const lastBoat = items.find((i) => i.title === "Last boat back")!;
    expect(lastBoat.hardTime && !lastBoat.hardTimeChecked).toBe(true);
    expect(items.filter((i) => !i.dayId).length).toBeGreaterThan(0);

    const note = await d.pinnedNotes.get(trip.id);
    expect(note?.body).toContain("mai sai nam pla");
  });

  it("queues every change for sync and keeps deletes as tombstones", async () => {
    const trip = (await db().trips.toArray())[0];
    const item = (await db().items.where("tripId").equals(trip.id).toArray())[0];
    const before = await db().outbox.count();
    const changed = await patch("items", item.id, { status: "skipped" });
    expect(changed?.version).toBe(item.version + 1);
    await remove("items", item.id);
    expect((await db().items.get(item.id))?.deleted).toBe(1);
    expect(await db().outbox.count()).toBe(before + 2);
  });

  it("keeps a pasted Google Maps link as a place even with no signal", async () => {
    const trip = (await db().trips.toArray())[0];
    const [it] = await capturePaste(trip.id, null, "dinner spot https://www.google.com/maps/place/Jay+Fai/@13.7527,100.5045,17z");
    expect(it.type).toBe("place");
    expect(it.dayId).toBeNull();
    await new Promise((r) => setTimeout(r, 50));
    const after = await db().items.get(it.id);
    const place = after?.placeId ? await db().places.get(after.placeId) : null;
    expect(place?.name).toBe("Jay Fai");
    expect(place?.lat).toBeCloseTo(13.7527);
  });

  it("exports a trip as plain JSON", async () => {
    const trip = (await db().trips.toArray())[0];
    const json = JSON.parse(await (await exportJson(trip.id)).text());
    expect(json.data.trips).toHaveLength(1);
    expect(json.data.days).toHaveLength(10);
  });
});
