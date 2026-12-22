import { describe, expect, it } from "vitest";
import { BAR_SHAPE, barPath, clampBumpX } from "../ui/kit/curved-bar";

const shape = { width: 360, height: 84, ...BAR_SHAPE };

describe("curved bottom bar", () => {
  it("keeps the bump clear of both rounded corners, on the first and last tab", () => {
    const tab = (shape.width - 0) / 4;
    const first = clampBumpX(tab / 2, shape);
    const last = clampBumpX(shape.width - tab / 2, shape);
    expect(first - shape.bumpWidth / 2).toBeGreaterThanOrEqual(shape.radius);
    expect(last + shape.bumpWidth / 2).toBeLessThanOrEqual(shape.width - shape.radius);
    expect(first + last).toBeCloseTo(shape.width); // mirror images
  });

  it("draws a bump that peaks at the centre and is symmetric", () => {
    const d = barPath(180, shape);
    expect(d).toContain("180 0"); // peak at the centre, at the very top
    const nums = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
    expect(Math.min(...nums)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...nums)).toBeLessThanOrEqual(shape.width);
    // Shoulders sit the same distance either side of the peak.
    expect(d).toContain(`L${180 - shape.bumpWidth / 2} ${shape.bump}`);
    expect(d).toContain(`${180 + shape.bumpWidth / 2} ${shape.bump} L`);
  });
});
