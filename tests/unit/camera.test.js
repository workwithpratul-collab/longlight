import { describe, expect, it } from "vitest";
import { cover, inside, LANDING, project } from "../../src/scene/camera.js";
import { fronts, heights } from "../../src/scene/tower.js";

describe("camera", () => {
  it("puts what it looks at in the middle of the picture", () => {
    for (const c of Object.values(LANDING)) {
      const [x, y] = project(c, c.at);
      expect(x).toBeCloseTo(0.5, 6);
      expect(y).toBeCloseTo(0.5, 6);
    }
  });
  it("shows higher floors higher up", () => {
    const [low, high] = [2, 12].map((f) => project(LANDING.wide, [24, 8, heights(f)[0]])[1]);
    expect(high).toBeLessThan(low);
  });
  it("covers the whole screen at any shape", () => {
    for (const [w, h] of [
      [1440, 810],
      [390, 844],
      [1000, 1000],
    ]) {
      const b = cover(LANDING.wide, w, h);
      expect(b.x).toBeLessThanOrEqual(0.001);
      expect(b.y).toBeLessThanOrEqual(0.001);
      expect(b.x + b.w).toBeGreaterThanOrEqual(w - 0.001);
      expect(b.y + b.h).toBeGreaterThanOrEqual(h - 0.001);
    }
  });
  it("knows which homes can be seen", () => {
    expect(fronts("801")).toHaveLength(2);
    expect(fronts("803")).toHaveLength(0);
    expect(
      inside(
        [
          [0, 0],
          [4, 0],
          [4, 4],
          [0, 4],
        ],
        2,
        2,
      ),
    ).toBe(true);
    expect(
      inside(
        [
          [0, 0],
          [4, 0],
          [4, 4],
          [0, 4],
        ],
        5,
        2,
      ),
    ).toBe(false);
  });
});
