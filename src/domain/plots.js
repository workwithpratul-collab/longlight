// Facts about each plot, measured from the site plan itself.

// Site plan in metres. x runs east, y runs north. The 3D model uses the same.
/** @typedef {{id:string, x0:number, x1:number, y0:number, y1:number, h:number}} Shape */
/** @type {Shape[]} */
export const PLOTS = [];
{
  /** @param {number} x @param {number} y @param {number} type */
  const add = (x, y, type) =>
    PLOTS.push({
      id: `P${PLOTS.length + 1}`,
      x0: x,
      x1: x + 14,
      y0: y,
      y1: y + 20,
      h: type === 2 ? 3.9 : 7.3,
    });
  [-58, -36].forEach((y, r) =>
    [-80, -64, -48, -26, -10, 6, 28, 44, 60].forEach((x, c) => add(x, y, (c * 5 + r * 2) % 3)),
  );
  [-4, 24].forEach((y, r) => [-80, -64, -48].forEach((x, c) => add(x, y, (c + r) % 3)));
}

const PARK = { x: -11, y: 23 };
/** @typedef {{id:string, widthM:number, depthM:number, areaSqft:number, facing:"north"|"south"|"west"|"east", roadM:number, parkM:number, corner:boolean, priceLakh:number, status:"available"|"sold"}} Plot */

/** @type {Plot[]} */
export const plots = PLOTS.map((p, i) => {
  const widthM = p.x1 - p.x0;
  const depthM = p.y1 - p.y0;
  // The front row opens to the south lane, the next row to the central avenue,
  // the western block to the lane beside the park.
  const west = p.y0 >= -4;
  const front = p.y0 === -58;
  const parkM =
    Math.round(Math.hypot((p.x0 + p.x1) / 2 - PARK.x, (p.y0 + p.y1) / 2 - PARK.y) / 5) * 5;
  const areaSqft = Math.round(widthM * depthM * 10.764);
  const roadM = west ? 5 : front ? 5 : 7;
  return {
    id: p.id,
    widthM,
    depthM,
    areaSqft,
    facing: west ? (p.y0 > 0 ? "south" : "north") : front ? "south" : "north",
    roadM,
    parkM,
    corner: [-80, -48, -26, 6, 28, 60].includes(p.x0),
    priceLakh: Math.round((areaSqft * (roadM === 7 ? 2350 : 2150)) / 100000),
    status: (i * 5) % 7 === 0 ? "sold" : "available",
  };
});
