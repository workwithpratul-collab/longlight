import { describe, expect, it } from "vitest";
import { cover, inside, LANDING, project, turned } from "../../src/scene/camera.js";
import { band, facing, front, heights, span, TURN_TO } from "../../src/scene/tower.js";
import { arrival, settled, shorter, sideAt, STEPS } from "../../src/scene/turn.js";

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
    expect(facing(LANDING.wide)).toEqual(["south", "west"]);
    for (const [side, degrees] of Object.entries(TURN_TO))
      for (const shape of /** @type {const} */ (["wide", "tall"]))
        expect(facing(turned(shape, degrees))).toContain(side);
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

describe("turning the building", () => {
  it("comes back to where it started after a full turn", () => {
    const [a, b] = [turned("wide", 0), turned("wide", 360)];
    a.from.forEach((n, i) => expect(b.from[i]).toBeCloseTo(n, 6));
  });
  it("sends every side once", () => {
    expect([...arrival()].sort((a, b) => a - b)).toEqual([...Array(STEPS).keys()]);
  });
  it("takes the shorter way round", () => {
    expect(shorter(350, 10)).toBe(20);
    expect(shorter(10, 350)).toBe(-20);
  });
  it("rests only where there is a sharp picture", () => {
    for (let d = -400; d < 400; d += 7) expect(sideAt(settled(d)) % 2).toBe(0);
    for (const d of Object.values(TURN_TO)) expect(settled(d)).toBe(d);
  });
  it("finds the floor under a point from any side", () => {
    for (let d = 0; d < 360; d += 45) {
      const camera = turned("wide", d);
      for (const f of [2, 7, 12]) {
        const [strip] = band(f, camera).map((s) => s.map((p) => project(camera, p)));
        const [x, y] = [0, 1].map((k) => strip.reduce((n, p) => n + p[k], 0) / 4);
        expect(inside(strip, x, y)).toBe(true);
      }
    }
  });
  it("glides between floors and marks the right home", () => {
    expect(span(6.5)[0]).toBeGreaterThan(span(6)[0]);
    expect(span(6.5)[0]).toBeLessThan(span(7)[0]);
    expect(front({ id: "701", facing: "west" }).every((p) => p[0] < 8)).toBe(true);
  });
});
