// Sample inventory for the fictional Longlight project. A real client's data
// replaces buildHomes() and nothing else has to change.

/** @typedef {import("./sun.js").Facing} Facing */
/** @typedef {"available"|"held"|"sold"} Status */
/** @typedef {{id:string, floor:number, corner:string, facing:Facing, beds:number, areaSqft:number, priceLakh:number, status:Status}} Home */

export const FLOORS = 12;
/** @type {{corner:string, facing:Facing, beds:number, areaSqft:number}[]} */
const TYPES = [
  { corner: "SW", facing: "west", beds: 3, areaSqft: 1480 },
  { corner: "SE", facing: "south", beds: 3, areaSqft: 1420 },
  { corner: "NE", facing: "east", beds: 2, areaSqft: 1120 },
  { corner: "NW", facing: "north", beds: 2, areaSqft: 1080 },
];

/** @returns {Home[]} */
export function buildHomes() {
  return Array.from({ length: FLOORS }, (_, f) => f + 1).flatMap((floor) =>
    TYPES.map((type, i) => {
      const n = (floor * 7 + i * 5) % 11;
      /** @type {Status} */
      const status = n < 3 ? "sold" : n === 3 ? "held" : "available";
      const priceLakh = Math.round((type.areaSqft * (4300 + floor * 45)) / 100000);
      return { id: `${floor}${String(i + 1).padStart(2, "0")}`, floor, ...type, priceLakh, status };
    }),
  );
}

/**
 * @param {Home[]} homes
 * @param {{facing?:Facing, beds?:number, maxLakh?:number, availableOnly?:boolean}} want
 */
export function filterHomes(homes, want) {
  return homes.filter(
    (h) =>
      (!want.facing || h.facing === want.facing) &&
      (!want.beds || h.beds === want.beds) &&
      (!want.maxLakh || h.priceLakh <= want.maxLakh) &&
      (!want.availableOnly || h.status === "available"),
  );
}
