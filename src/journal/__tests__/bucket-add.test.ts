import { describe, expect, it } from "vitest";
import { flagOf, parseAdd } from "../bucket-add";

describe("the bucket list add box", () => {
  it("tags an idea to a place", () => {
    expect(parseAdd("bungee jump in Kyoto")).toEqual({ url: null, what: "bungee jump", where: "Kyoto" });
    expect(parseAdd("Bungee jump, Japan")).toEqual({ url: null, what: "Bungee jump", where: "Japan" });
    expect(parseAdd("ramen near Shinjuku")).toEqual({ url: null, what: "ramen", where: "Shinjuku" });
  });
  it("keeps a place or an idea on its own", () => {
    expect(parseAdd("Kyoto")).toEqual({ url: null, what: "Kyoto", where: null });
    expect(parseAdd("see the northern lights")).toEqual({ url: null, what: "see the northern lights", where: null });
  });
  it("keeps a pasted link apart", () => {
    expect(parseAdd("https://www.instagram.com/p/abc/")).toEqual({ url: "https://www.instagram.com/p/abc/", what: "", where: null });
    expect(parseAdd("this café https://www.instagram.com/p/abc/ in Lisbon").where).toBe("Lisbon");
  });
  it("shows a flag for a country code", () => {
    expect(flagOf("JP")).toBe("🇯🇵");
    expect(flagOf(null)).toBe("");
  });
});
