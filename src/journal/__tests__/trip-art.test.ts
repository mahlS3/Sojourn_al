import { describe, expect, it } from "vitest";
import { sceneFor, tripArt } from "../trip-art";

describe("trip pictures", () => {
  it("picks a scene from the place", () => {
    expect(sceneFor({ title: "Lisbon", destination: null })).toBe("coast");
    expect(sceneFor({ title: "Japan", destination: { name: "Kyoto", lat: 0, lng: 0, country: "Japan", countryCode: "JP" } })).toBe("mountains");
    expect(sceneFor({ title: "Swiss trip", destination: { name: "Switzerland", lat: 0, lng: 0, country: "Switzerland", countryCode: "CH" } })).toBe("mountains");
    expect(sceneFor({ title: "Bangkok", destination: null })).toBe("city");
  });
  it("makes an SVG picture", () => {
    const u = tripArt("city", "abc");
    expect(u.startsWith("data:image/svg+xml")).toBe(true);
    expect(decodeURIComponent(u)).toContain("<svg");
  });
});
