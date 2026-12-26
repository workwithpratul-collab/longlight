// The tower's measurements, shared with the 3D model in render/model.
import { floorLevel, project } from "./camera.js";

const T = { x0: 8, x1: 40, y0: 10, y1: 30, base: 0.6, floor: 3.3, lobby: 1.4 };
const OUT = 2; // how far the balconies stand out
const [midX, midY] = [(T.x0 + T.x1) / 2, (T.y0 + T.y1) / 2];

/** @typedef {import("./camera.js").V3} V3 */

/** @param {number} floor 1 to 12 @returns {[number, number]} bottom and top, in metres */
export const heights = (floor) => [
  T.base + (floor - 1) * T.floor + (floor > 1 ? T.lobby : 0),
  T.base + floor * T.floor + T.lobby,
];

const [WEST, EAST, SOUTH, NORTH] = [T.x0 - OUT, T.x1 + OUT, T.y0 - OUT, T.y1 + OUT];
/** The four sides: which way each looks, and a strip of it between two heights. */
const SIDES = {
  south: { out: [0, -1], a: WEST, b: EAST, at: (/** @type {number} */ t) => [t, SOUTH] },
  north: { out: [0, 1], a: WEST, b: EAST, at: (/** @type {number} */ t) => [t, NORTH] },
  west: { out: [-1, 0], a: SOUTH, b: NORTH, at: (/** @type {number} */ t) => [WEST, t] },
  east: { out: [1, 0], a: SOUTH, b: NORTH, at: (/** @type {number} */ t) => [EAST, t] },
};
/** @typedef {keyof typeof SIDES} Side */

/** @param {Side} side @param {number} a @param {number} b @param {number} z0 @param {number} z1 @returns {V3[]} */
const strip = (side, a, b, z0, z1) =>
  /** @type {[number, number][]} */ ([[a, z0], [b, z0], [b, z1], [a, z1]]).map(([t, z]) => /** @type {V3} */ ([...SIDES[side].at(t), z])); // prettier-ignore

/** The sides a camera can see. @param {import("./camera.js").Camera} camera @returns {Side[]} */
export const facing = (camera) =>
  /** @type {Side[]} */ (Object.keys(SIDES)).filter((name) => {
    const { out, at, a } = SIDES[name];
    const [x, y] = at(a);
    return (camera.from[0] - x) * out[0] + (camera.from[1] - y) * out[1] > 6;
  });

/**
 * Bottom and top of a floor. Takes parts of a floor too, so the marked strip can
 * glide from one to the next.
 * @param {number} floor @returns {[number, number]}
 */
export function span(floor) {
  const f = Math.max(1, Math.min(12, floor));
  const [low, high] = [heights(Math.floor(f)), heights(Math.ceil(f))];
  const t = f - Math.floor(f);
  // The lobby and garden trees hide the foot of the first floor.
  return [Math.max(2.6, low[0] + (high[0] - low[0]) * t), low[1] + (high[1] - low[1]) * t];
}

/** A whole floor, on the sides a camera can see. @param {number} floor @param {import("./camera.js").Camera} camera @returns {V3[][]} */
export function band(floor, camera) {
  const [z0, z1] = span(floor);
  return facing(camera).map((s) => strip(s, SIDES[s].a + 0.5, SIDES[s].b - 0.5, z0, z1));
}

/** The balcony side of one home. @param {{id:string, facing:Side}} home @returns {V3[]} */
export function front(home) {
  const n = Number(home.id) % 100;
  const [z0, z1] = span(Math.floor(Number(home.id) / 100));
  const [a, b] = {
    1: [SOUTH + 0.5, midY],
    2: [midX, EAST - 0.5],
    3: [midY, NORTH - 0.5],
    4: [WEST + 0.5, midX],
  }[n] ?? [WEST, midX];
  return strip(home.facing, a, b, z0 + 0.25, z1 - 0.25);
}

/** How far to turn the building so a side is seen best, in steps that have a sharp picture. @type {Record<Side, number>} */
export const TURN_TO = { west: 320, south: 15, east: 110, north: 205 };

/** The outline of one home on its opened floor, at the top of its walls. @param {string} id @returns {V3[]} */
export function plate(id) {
  const n = Number(id) % 100;
  const z = floorLevel(Math.floor(Number(id) / 100)) + 2.62;
  const [x0, x1] = n === 1 || n === 4 ? [T.x0, midX] : [midX, T.x1];
  const [y0, y1] = n < 3 ? [T.y0, midY] : [midY, T.y1];
  return [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]; // prettier-ignore
}

/**
 * Shapes in the township turned into points on screen.
 * @param {import("./camera.js").Camera} camera @param {import("./camera.js").Box} box
 * @param {V3[][]} shapes @returns {[number, number][][]}
 */
export const place = (camera, box, shapes) =>
  shapes.map((shape) =>
    shape.map((p) => {
      const [u, v] = project(camera, p);
      return [box.x + u * box.w, box.y + v * box.h];
    }),
  );
