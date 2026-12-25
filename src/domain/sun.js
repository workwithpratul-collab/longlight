// Where the sun is, from date, time and place. Standard low-precision solar
// formulas (NOAA solar calculator method), good to well under a degree.
const RAD = Math.PI / 180;

/** Raipur, Chhattisgarh. India uses one time zone, UTC+5:30. */
export const RAIPUR = { lat: 21.25, lon: 81.63, utcOffsetMin: 330 };

/** @typedef {{lat:number, lon:number, utcOffsetMin:number}} Place */
/** @typedef {{azimuth:number, altitude:number}} Sun  degrees; azimuth clockwise from north */

/**
 * @param {string} isoDate YYYY-MM-DD
 * @param {number} minutes local clock minutes after midnight
 * @param {Place} [place]
 * @returns {Sun}
 */
export function sunPosition(isoDate, minutes, place = RAIPUR) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const utcDays = Date.UTC(y, m - 1, d) / 86400000 + (minutes - place.utcOffsetMin) / 1440;
  const n = utcDays - 10957.5; // days since 2000-01-01 12:00 UTC
  const L = 280.46 + 0.9856474 * n;
  const g = (357.528 + 0.9856003 * n) * RAD;
  const lambda = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const eps = (23.439 - 0.0000004 * n) * RAD;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lambda), Math.cos(lambda));
  const dec = Math.asin(Math.sin(eps) * Math.sin(lambda));
  const sidereal = (280.46062 + 360.98564737 * n + place.lon) * RAD;
  const h = sidereal - ra;
  const lat = place.lat * RAD;
  const alt = Math.asin(
    Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h),
  );
  const az = Math.atan2(-Math.sin(h), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(h));
  return { azimuth: (az / RAD + 360) % 360, altitude: alt / RAD };
}

/** Compass bearing each side of a building faces. */
export const FACING = /** @type {const} */ ({ north: 0, east: 90, south: 180, west: 270 });
/** @typedef {keyof typeof FACING} Facing */

/**
 * First and last minute of direct sun on a wall, ignoring shade from other
 * buildings and trees. Null when that side gets none.
 * @param {string} isoDate
 * @param {Facing} facing
 * @param {Place} [place]
 * @returns {{from:number, to:number, total:number, spans:{from:number,to:number}[]}|null}
 */
export function directSun(isoDate, facing, place = RAIPUR) {
  let from = -1;
  let to = -1;
  let total = 0;
  /** @type {{from:number,to:number}[]} */
  const spans = [];
  for (let t = 0; t < 1440; t += 5) {
    const s = sunPosition(isoDate, t, place);
    // Under 3 degrees the light is too weak and too easily blocked to promise.
    // Under 0.12 it only grazes the wall, which nobody would call sunny.
    const square = Math.cos(s.altitude * RAD) * Math.cos((s.azimuth - FACING[facing]) * RAD);
    const lit = s.altitude > 3 && square > 0.12;
    if (!lit) continue;
    if (from < 0) from = t;
    if (!spans.length || t - to > 5) spans.push({ from: t, to: t });
    to = spans[spans.length - 1].to = t;
    total += 5;
  }
  return from < 0 ? null : { from, to, total, spans };
}

/** @param {number} minutes */
export function clock(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/**
 * The minute when direct sun reaches furthest into a room, or null if none does.
 * @param {string} isoDate
 * @param {Facing} facing
 * @param {Place} [place]
 */
export function bestLight(isoDate, facing, place = RAIPUR) {
  let best = null;
  let score = 0;
  for (let t = 0; t < 1440; t += 5) {
    const s = sunPosition(isoDate, t, place);
    const towards = Math.cos((s.azimuth - FACING[facing]) * RAD);
    // Above 10 degrees, so the answer isn't a moment when trees would hide the sun.
    if (s.altitude < 10 || towards < 0.05) continue;
    const reach = towards / Math.tan(s.altitude * RAD);
    if (reach > score) [best, score] = [t, reach];
  }
  return best;
}

/** "12:40 pm to 5:55 pm", with "and" when the sun leaves and comes back. @param {{from:number,to:number}[]} spans */
export const hours = (spans) =>
  spans.map((s) => `${clock(s.from)} to ${clock(s.to)}`).join(" and ");
