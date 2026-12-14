import { describe, expect, it } from "vitest";
import { dateFromFileName, resolveCaptureTime } from "../capture-time";
import { matchItem } from "../place-match";
import { findUrls, linkKind, parseGoogleMapsUrl } from "../links";
import { datesBetween, wallFromString, wallToInstant, instantToWall, wallToString } from "../time";

const trip = {
  timeZone: "Asia/Bangkok",
  homeTimeZone: "Africa/Addis_Ababa",
  startDate: "2026-12-01",
  endDate: "2026-12-10",
};

describe("time helpers", () => {
  it("round-trips a wall clock through an instant", () => {
    const w = wallFromString("2026-12-08T20:27")!;
    const utc = wallToInstant(w, "Asia/Bangkok");
    expect(new Date(utc).toISOString()).toBe("2026-12-08T13:27:00.000Z");
    expect(wallToString(instantToWall(utc, "Asia/Bangkok"))).toBe("2026-12-08T20:27");
  });
  it("lists trip days", () => {
    expect(datesBetween("2026-12-01", "2026-12-10")).toHaveLength(10);
    expect(datesBetween("2026-12-30", "2027-01-02")).toEqual([
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
    ]);
  });
});

describe("capture time", () => {
  it("uses DateTimeOriginal with its offset", () => {
    const r = resolveCaptureTime({
      exif: { DateTimeOriginal: "2026:12:08 20:27:01", OffsetTimeOriginal: "+07:00" },
      trip,
    });
    expect(r.source).toBe("exif_original");
    expect(r.local).toBe("2026-12-08T20:27:01");
  });

  it("phone left on home time (UTC+3) with an offset still lands on the right Bangkok day", () => {
    // 22:30 in Addis on 7 Dec is 02:30 on 8 Dec in Bangkok
    const r = resolveCaptureTime({
      exif: { DateTimeOriginal: "2026:12:07 22:30:00", OffsetTimeOriginal: "+03:00" },
      trip,
    });
    expect(r.date).toBe("2026-12-08");
    expect(r.local).toBe("2026-12-08T02:30:00");
  });

  it("phone on home time without an offset is fixed by the camera-clock setting", () => {
    const exif = { DateTimeOriginal: "2026:12:07 22:30:00" };
    expect(resolveCaptureTime({ exif, trip }).date).toBe("2026-12-07");
    expect(resolveCaptureTime({ exif, trip, cameraClock: "home" }).date).toBe("2026-12-08");
  });

  it("falls back to DateTimeDigitized", () => {
    const r = resolveCaptureTime({ exif: { DateTimeDigitized: "2026:12:05 17:10:00" }, trip });
    expect(r.source).toBe("exif_digitized");
    expect(r.local).toBe("2026-12-05T17:10:00");
  });

  it("Samsung 20261208_202701.jpg with metadata stripped lands on Day 08 at 20:27", () => {
    const r = resolveCaptureTime({ exif: null, fileName: "20261208_202701.jpg", trip });
    expect(r.source).toBe("filename");
    expect(r.date).toBe("2026-12-08");
    expect(r.local?.slice(11, 16)).toBe("20:27");
  });

  it("Pixel file names are UTC", () => {
    const r = resolveCaptureTime({ fileName: "PXL_20261208_132701123.jpg", trip });
    expect(r.local?.slice(0, 16)).toBe("2026-12-08T20:27");
  });

  it("WhatsApp names give a date but no time", () => {
    const r = resolveCaptureTime({ fileName: "IMG-20261208-WA0012.jpg", trip });
    expect(r.date).toBe("2026-12-08");
    expect(r.hasTime).toBe(false);
    expect(r.local).toBeNull();
  });

  it("a chat-app photo with no date goes to the undated pile, never today", () => {
    const now = Date.UTC(2026, 11, 6, 5, 0, 0); // during the trip
    const r = resolveCaptureTime({ fileName: "photo.jpg", lastModified: now, trip });
    expect(r.local).toBeNull();
    expect(r.date).toBeNull();
    expect(r.source).toBe("none");
    expect(r.suggestion).toBe("2026-12-06T12:00:00");
  });

  it("ignores placeholder EXIF dates", () => {
    const r = resolveCaptureTime({ exif: { DateTimeOriginal: "0000:00:00 00:00:00" }, trip });
    expect(r.source).toBe("none");
  });

  it("reads other file name shapes", () => {
    expect(dateFromFileName("Screenshot_20261205-201400.png")?.wall.h).toBe(20);
    expect(dateFromFileName("Screenshot 2026-12-05 at 20.14.00.png")?.wall.mi).toBe(14);
    expect(dateFromFileName("IMG_20261202_101500.jpg")?.wall.d).toBe(2);
    expect(dateFromFileName("IMG_4512.HEIC")).toBeNull();
  });
});

describe("plan matching", () => {
  const items = [
    { id: "iconsiam", startTime: "17:00", endTime: "18:45" },
    { id: "cruise", startTime: "19:15", endTime: "21:15" },
    { id: "khaosan", startTime: "22:00" },
  ];
  it("the 20:27 photo with no GPS lands on the cruise", () => {
    expect(matchItem({ time: "20:27" }, items)).toEqual({ itemId: "cruise", by: "time" });
  });
  it("no item at that time means no match", () => {
    expect(matchItem({ time: "08:00" }, items)).toBeNull();
  });
  it("GPS beats time", () => {
    const withPlaces = [
      { id: "a", startTime: "20:00", endTime: "21:00", place: { lat: 13.7, lng: 100.5 } },
      { id: "b", startTime: "09:00", place: { lat: 13.7465, lng: 100.5348 } },
    ];
    expect(matchItem({ time: "20:30", lat: 13.7466, lng: 100.535 }, withPlaces)).toEqual({
      itemId: "b",
      by: "gps",
    });
  });
});

describe("links", () => {
  it("finds links in pasted text", () => {
    expect(
      findUrls("look https://www.instagram.com/p/abc/ and https://maps.app.goo.gl/xyz."),
    ).toEqual(["https://www.instagram.com/p/abc/", "https://maps.app.goo.gl/xyz"]);
  });
  it("knows link kinds", () => {
    expect(linkKind("https://vm.tiktok.com/abc")).toBe("tiktok");
    expect(linkKind("https://maps.app.goo.gl/xyz")).toBe("google_maps");
    expect(linkKind("https://www.google.com/maps/place/Foo")).toBe("google_maps");
    expect(linkKind("https://example.com/maps")).toBe("web");
  });
  it("reads a place from a Google Maps link", () => {
    const p = parseGoogleMapsUrl(
      "https://www.google.com/maps/place/Warehouse+30/@13.7256,100.5135,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d13.7259!4d100.5144",
    );
    expect(p).toEqual({ name: "Warehouse 30", lat: 13.7259, lng: 100.5144 });
    expect(parseGoogleMapsUrl("https://maps.google.com/?q=13.7563,100.5018")).toEqual({
      name: null,
      lat: 13.7563,
      lng: 100.5018,
    });
    expect(
      parseGoogleMapsUrl("https://www.google.com/maps/search/?api=1&query=Lumpini+Park")?.name,
    ).toBe("Lumpini Park");
  });
});
