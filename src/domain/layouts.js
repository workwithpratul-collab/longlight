// Room layouts, in metres from the home's outer corner: u runs inward along the
// long side, v inward from the front. Each corner of the tower mirrors them.
// Samples. A client's approved plans replace this file.

/** @typedef {[number,number,number,number]} Rect u0, u1, v0, v1 */
/** @typedef {"bed"|"head"|"sofa"|"table"|"wood"|"counter"|"bath"} Kind */
/** @typedef {{walls:Rect[], windows:{on:"u"|"v", from:number, to:number, room:Rect}[], things:{at:Rect, h:number, kind:Kind}[]}} Layout */

/** @param {number} u @param {number} [w] @returns {Layout["things"]} */
const bed = (u, w = 1.7) => [
  { at: [u, u + w, 1.9, 3.9], h: 0.55, kind: "bed" },
  { at: [u, u + w, 3.9, 4.05], h: 1, kind: "head" },
];
/** @type {Layout["things"]} */
const living = [
  { at: [5, 5.9, 1.2, 3.8], h: 0.75, kind: "sofa" },
  { at: [3.1, 4.1, 1.9, 3.1], h: 0.4, kind: "wood" },
  { at: [1.6, 3.6, 5, 6], h: 0.75, kind: "table" },
  { at: [0.3, 4.2, 9.2, 9.8], h: 0.9, kind: "counter" },
];

/** @type {Record<2|3, Layout>} */
export const LAYOUTS = {
  3: {
    walls: [
      [6.5, 6.65, 0, 4.4],
      [6.5, 6.65, 6, 10],
      [9.8, 9.95, 0, 4.6],
      [13, 13.15, 0, 4.6],
      [7.6, 9.8, 4.5, 4.65],
      [10.9, 13, 4.5, 4.65],
      [14.1, 16, 4.5, 4.65],
      [6.5, 12.6, 6, 6.15],
      [9.5, 9.65, 6.1, 10],
      [12.5, 12.65, 6, 10],
    ],
    windows: [
      { on: "u", from: 0.6, to: 4.4, room: [0, 6.5, 0, 10] },
      { on: "u", from: 5.2, to: 9, room: [0, 6.5, 0, 10] },
      { on: "v", from: 0.8, to: 5.6, room: [0, 6.5, 0, 10] },
      { on: "v", from: 7.2, to: 9.3, room: [6.6, 9.8, 0, 4.5] },
      { on: "v", from: 10.5, to: 12.5, room: [9.9, 13, 0, 4.5] },
      { on: "v", from: 13.6, to: 15.5, room: [13.1, 16, 0, 4.5] },
    ],
    things: [
      ...living,
      ...bed(7.4),
      ...bed(10.7),
      ...bed(13.8, 1.4),
      { at: [6.9, 8.5, 9, 9.7], h: 0.5, kind: "bath" },
      { at: [10, 11.6, 9, 9.7], h: 0.5, kind: "bath" },
    ],
  },
  2: {
    walls: [
      [6.8, 6.95, 0, 4.4],
      [6.8, 6.95, 6, 10],
      [11.3, 11.45, 0, 4.6],
      [8, 11.3, 4.5, 4.65],
      [12.5, 16, 4.5, 4.65],
      [6.8, 12.6, 6, 6.15],
      [12.5, 12.65, 6, 10],
    ],
    windows: [
      { on: "u", from: 0.6, to: 4.4, room: [0, 6.8, 0, 10] },
      { on: "u", from: 5.2, to: 9, room: [0, 6.8, 0, 10] },
      { on: "v", from: 0.8, to: 5.8, room: [0, 6.8, 0, 10] },
      { on: "v", from: 7.8, to: 10.6, room: [6.9, 11.3, 0, 4.5] },
      { on: "v", from: 12.4, to: 15.2, room: [11.4, 16, 0, 4.5] },
    ],
    things: [
      ...living,
      ...bed(8.3),
      ...bed(12.8),
      { at: [7.2, 8.9, 9, 9.7], h: 0.5, kind: "bath" },
      { at: [10.2, 12.1, 6.5, 7.3], h: 1.4, kind: "wood" },
    ],
  },
};
