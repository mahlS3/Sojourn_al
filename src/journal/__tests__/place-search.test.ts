import { describe, expect, it } from "vitest";
import { matchCountries } from "../ui/kit/PlaceSearch";

describe("country matching for the place search", () => {
  it("puts names that start with the words first", () => {
    expect(matchCountries("por")[0].country.code).toBe("PT");
  });
  it("finds a country by its capital", () => {
    const hit = matchCountries("lisbon")[0];
    expect(hit.country.code).toBe("PT");
    expect(hit.viaCapital).toBe(true);
  });
  it("ignores accents and case", () => {
    expect(matchCountries("BOGOTA").some((h) => h.country.code === "CO")).toBe(true);
  });
  it("gives nothing for empty words", () => {
    expect(matchCountries("  ")).toEqual([]);
  });
});
