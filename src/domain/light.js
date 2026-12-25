// Turns sun hours into the way people talk about light.
import { directSun, FACING } from "./sun.js";

/** @typedef {import("./sun.js").Facing} Facing */
/** @typedef {"morning"|"day"|"evening"|"shade"} Light */

export const SEASONS = {
  summer: { label: "June", date: "2027-06-21", long: "21 June" },
  equinox: { label: "March", date: "2027-03-20", long: "20 March" },
  winter: { label: "December", date: "2027-12-22", long: "22 December" },
};
/** @typedef {keyof typeof SEASONS} Season */

/** @type {{id:Light, label:string}[]} */
export const LIGHTS = [
  { id: "morning", label: "Morning sun" },
  { id: "day", label: "Sun most of the day" },
  { id: "evening", label: "Evening sun" },
  { id: "shade", label: "Mostly shade" },
];

/**
 * Which kinds of light one side of the tower gets on a date. A side can have
 * more than one: in June, north gets both early and late sun.
 * @param {string} date
 * @param {Facing} facing
 * @returns {Set<Light>}
 */
export function lightsOf(date, facing) {
  const sun = directSun(date, facing);
  /** @type {Set<Light>} */
  const kinds = new Set();
  if (!sun || sun.total < 90) return kinds.add("shade");
  if (sun.total >= 8 * 60) kinds.add("day");
  else {
    if (sun.from < 8.5 * 60) kinds.add("morning");
    if (sun.to > 16.5 * 60) kinds.add("evening");
  }
  if (!kinds.size) kinds.add("day");
  return kinds;
}

/** @param {string} date @param {Light} light @returns {Facing[]} */
export const sidesWith = (date, light) =>
  /** @type {Facing[]} */ (Object.keys(FACING)).filter((f) => lightsOf(date, f).has(light));
