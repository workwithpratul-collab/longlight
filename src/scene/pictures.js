// Loads the rendered pictures and films, and says which ones suit a moment.
const BASE = import.meta.env.BASE_URL;

/** Times of day that were rendered, in minutes after midnight, for 24 December. */
export const DAY_TIMES = [410, 440, 540, 630, 720, 900, 1005, 1030, 1055, 1095];
/** Times an opened floor was rendered at. */
export const FLOOR_TIMES = [440, 630, 1005, 1095];
/** The hour of the drop and of every opening floor. */
export const ARRIVAL = 440;

/** @param {string} path */
export const url = (path) => `${BASE}${path}`;
/** @param {number} floor */
export const two = (floor) => String(floor).padStart(2, "0");

/** @type {Map<string, HTMLImageElement>} */
const cache = new Map();
/** @param {string} path @param {() => void} [ready] */
export function picture(path, ready) {
  let image = cache.get(path);
  if (!image) {
    image = new Image();
    image.decoding = "async";
    image.src = url(path);
    cache.set(path, image);
  }
  if (ready && !image.complete) image.addEventListener("load", ready, { once: true });
  return image;
}
/** Loads and unpacks a picture before it is needed. @param {string} path */
export const prepare = (path) =>
  picture(path)
    .decode()
    .catch(() => {});
/** @param {HTMLImageElement} image */
export const loaded = (image) => image.complete && image.naturalWidth > 0;

/**
 * The two rendered times around a moment, and how far between them it is.
 * @param {number[]} times @param {number} minutes @returns {{a:number, b:number, t:number}}
 */
export function around(times, minutes) {
  const m = Math.max(times[0], Math.min(times[times.length - 1], minutes));
  let i = 0;
  while (i < times.length - 2 && m > times[i + 1]) i++;
  return { a: times[i], b: times[i + 1], t: (m - times[i]) / (times[i + 1] - times[i]) };
}
