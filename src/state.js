// What the visitor has chosen. Every part of the page reads from here and is
// told when it changes; no part talks to another directly.
import { buildHomes } from "./domain/homes.js";

/** @typedef {{light: import("./domain/light.js").Light|null, season: import("./domain/light.js").Season, floor: number|null, home: string|null, inside: string|null, plot: string|null}} Choice inside is the show home being walked through */

export const homes = buildHomes();
/** @type {Choice} */
export const choice = {
  light: null,
  season: "winter",
  floor: null,
  home: null,
  inside: null,
  plot: null,
};
/** @type {((changed: Partial<Choice>) => void)[]} */
const listeners = [];

/** @param {(changed: Partial<Choice>) => void} fn */
export const onChoice = (fn) => void listeners.push(fn);
/** @param {Partial<Choice>} next */
export function choose(next) {
  // A home is always on an open floor, and leaving the floor leaves the home.
  if (next.home) next = { floor: Number(next.home.slice(0, -2)), ...next };
  if (next.floor === null) next = { home: null, inside: null, ...next };
  /** @type {Partial<Choice>} */
  const changed = Object.fromEntries(
    Object.entries(next).filter(([k, v]) => choice[/** @type {keyof Choice} */ (k)] !== v),
  );
  if (!Object.keys(changed).length) return;
  Object.assign(choice, changed);
  for (const fn of listeners) fn(changed);
}
export const chosenHome = () => homes.find((h) => h.id === choice.home) ?? null;
