import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORIES, rememberUsualCategories, usualCategories } from "../categories";

function memory() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

describe("usual categories", () => {
  it("starts with the defaults", () => {
    expect(usualCategories(memory())).toEqual(DEFAULT_CATEGORIES);
  });
  it("remembers the last new trip's picks", () => {
    const s = memory();
    rememberUsualCategories(["food", "nightlife", "tag:surf"], s);
    expect(usualCategories(s)).toEqual(["food", "nightlife", "tag:surf"]);
  });
  it("ignores an empty pick and a broken value", () => {
    const s = memory();
    rememberUsualCategories([], s);
    expect(usualCategories(s)).toEqual(DEFAULT_CATEGORIES);
    s.setItem("sj-usual-categories", "{not json");
    expect(usualCategories(s)).toEqual(DEFAULT_CATEGORIES);
  });
});
