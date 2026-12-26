// The cameras the pictures were rendered with. Because we know them exactly, a
// tap on a picture can be turned back into a floor, a home or a plot.

/** @typedef {[number,number,number]} V3 metres: east, north, up */
/** @typedef {{from:V3, at:V3, lens:number, width:number, height:number, crop?:[number,number,number]}} Camera crop is how much closer, and around which share of the picture */
/** @typedef {{x:number, y:number, w:number, h:number}} Box where a picture sits on the canvas */

/** @type {Record<"wide"|"tall", Camera>} the view the flight ends on */
export const LANDING = {
  wide: { from: [-37, -94, 25], at: [8, 10, 18.5], lens: 31, width: 1920, height: 1080 },
  tall: { from: [-38, -93, 27], at: [12, 14, 15], lens: 25, width: 900, height: 1600 },
};
/** The first screen frames the landing view closer, so the building fills it. @type {Record<"wide"|"tall", [number,number,number]>} */
export const CLOSE = { wide: [1.3, 0.56, 0.46], tall: [1.7, 0.58, 0.46] };
const MIDDLE = [24, 20];
/** The landing view swung round the middle of the tower. @param {"wide"|"tall"} shape @param {number} degrees @returns {Camera} */
export function turned(shape, degrees) {
  const a = (degrees * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  /** @param {V3} p @returns {V3} */
  const swing = ([x, y, z]) => {
    const [u, v] = [x - MIDDLE[0], y - MIDDLE[1]];
    return [MIDDLE[0] + u * c - v * s, MIDDLE[1] + u * s + v * c, z];
  };
  const view = LANDING[shape];
  return {
    ...view,
    from: swing(view.from),
    at: swing(view.at),
    crop: CLOSE[shape],
    ...(shape === "wide" ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 }),
  };
}

/** Height of a floor's boards above the ground. @param {number} floor */
export const floorLevel = (floor) => (floor > 1 ? 0.6 + (floor - 1) * 3.3 + 1.42 : 0.62);

/** The view down into an opened floor. It keeps the same place above every floor. @param {"wide"|"tall"} shape @param {number} floor @returns {Camera} */
export function overFloor(shape, floor) {
  const z = floorLevel(floor);
  return shape === "wide"
    ? { from: [29, -19.5, z + 45], at: [34, 17.4, z], lens: 31, width: 1920, height: 1080 }
    : { from: [-9, 20.3, z + 42], at: [10.4, 20, z], lens: 25, width: 1080, height: 1920 };
}
/** Lens at the end of the walk inside, so the 360 view can start from the same picture. */
export const INSIDE_LENS = { wide: 17, tall: 15 };

/** The township from the air, where the plots are chosen. @type {Record<"wide"|"tall", Camera>} */
export const SKY = {
  wide: { from: [-150, -265, 205], at: [0, -13, 2], lens: 41, width: 1920, height: 1080 },
  tall: { from: [-185, -45, 165], at: [-5, -3, 0], lens: 25, width: 1080, height: 1920 },
};

/** @param {V3} v @returns {V3} */
const unit = (v) => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
/** @param {V3} a @param {V3} b */
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** @param {V3} a @param {V3} b @returns {V3} */
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

/**
 * Where a point in the township appears, as shares of the picture's width and height.
 * @param {Camera} c @param {V3} p @returns {[number, number]}
 */
export function project(c, p) {
  const f = unit([c.at[0] - c.from[0], c.at[1] - c.from[1], c.at[2] - c.from[2]]);
  const r = unit(cross(f, [0, 0, 1]));
  const u = cross(r, f);
  /** @type {V3} */
  const d = [p[0] - c.from[0], p[1] - c.from[1], p[2] - c.from[2]];
  const z = dot(d, f);
  // Blender's lens is measured on a 36 mm sensor along the longer side.
  const k = (c.lens / 36) * Math.max(c.width, c.height);
  const [x, y] = [0.5 + (dot(d, r) / z) * (k / c.width), 0.5 - (dot(d, u) / z) * (k / c.height)];
  if (!c.crop) return [x, y];
  const [closer, cx, cy] = c.crop;
  return [0.5 + (x - cx) * closer, 0.5 + (y - cy) * closer];
}

/**
 * Fills a canvas with a picture, keeping the given point as close to its share as possible.
 * @param {{width:number, height:number}} picture @param {number} W @param {number} H
 * @param {[number, number]} [focus] @returns {Box}
 */
export function cover(picture, W, H, focus = [0.58, 0.45]) {
  const k = Math.max(W / picture.width, H / picture.height);
  const w = picture.width * k;
  const h = picture.height * k;
  return { x: (W - w) * focus[0], y: (H - h) * focus[1], w, h };
}

/** @param {[number, number][]} shape @param {number} x @param {number} y */
export function inside(shape, x, y) {
  let hit = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [xi, yi] = shape[i];
    const [xj, yj] = shape[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
