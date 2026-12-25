// The tower's measurements, shared with the 3D model in render/model.
import { floorLevel, overFloor, project } from "./camera.js";

const T = { x0: 8, x1: 40, y0: 10, y1: 30, base: 0.6, floor: 3.3, lobby: 1.4 };
const OUT = 2; // how far the balconies stand out
const [midX, midY] = [(T.x0 + T.x1) / 2, (T.y0 + T.y1) / 2];

/** @typedef {import("./camera.js").V3} V3 */

/** @param {number} floor 1 to 12 @returns {[number, number]} bottom and top, in metres */
export const heights = (floor) => [
  T.base + (floor - 1) * T.floor + (floor > 1 ? T.lobby : 0),
  T.base + floor * T.floor + T.lobby,
];

/** @param {number} a @param {number} b @param {number} z0 @param {number} z1 @returns {V3[]} */
const south = (a, b, z0, z1) => [[a, T.y0 - OUT, z0], [b, T.y0 - OUT, z0], [b, T.y0 - OUT, z1], [a, T.y0 - OUT, z1]]; // prettier-ignore
/** @param {number} a @param {number} b @param {number} z0 @param {number} z1 @returns {V3[]} */
const west = (a, b, z0, z1) => [[T.x0 - OUT, a, z0], [T.x0 - OUT, b, z0], [T.x0 - OUT, b, z1], [T.x0 - OUT, a, z1]]; // prettier-ignore

/** @param {number} floor The lobby and garden trees hide the foot of the first floor. */
const span = (floor) => {
  const [z0, z1] = heights(floor);
  return /** @type {[number, number]} */ ([z0 < 1 ? 2.6 : z0, z1]);
};

/**
 * The parts of one home's front that the tower picture can see. Homes ending
 * in 03 are on the far side, so they have none.
 * @param {string} id @returns {V3[][]}
 */
export function fronts(id) {
  const n = Number(id) % 100;
  const [z0, z1] = span(Math.floor(Number(id) / 100));
  const [x, y] = [T.x0 - OUT, T.y0 - OUT];
  if (n === 1) return [south(x + 1, midX, z0, z1), west(y + 1, midY, z0, z1)];
  if (n === 2) return [south(midX, T.x1 + OUT - 0.6, z0, z1)];
  if (n === 4) return [west(midY, T.y1 + OUT - 0.6, z0, z1)];
  return [];
}

/** Both visible faces of a whole floor. @param {number} floor @returns {V3[][]} */
export function band(floor) {
  const [z0, z1] = span(floor);
  return [
    south(T.x0 - OUT + 0.6, T.x1 + OUT - 0.6, z0, z1),
    west(T.y0 - OUT + 0.6, T.y1 + OUT - 0.6, z0, z1),
  ];
}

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

export { overFloor };
