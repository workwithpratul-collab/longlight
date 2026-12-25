import { expect, test } from "vitest";
import { bestLight, clock, directSun, sunPosition } from "../../src/domain/sun.js";

/** @param {string} date */
function daylight(date) {
  let rise = 0;
  let set = 0;
  let peak = -90;
  for (let t = 0; t < 1440; t++) {
    const a = sunPosition(date, t).altitude;
    if (a > -0.833 && !rise) rise = t;
    if (a > -0.833) set = t;
    peak = Math.max(peak, a);
  }
  return { rise, set, peak };
}

test("noon height matches geometry: 90 - latitude +/- tilt", () => {
  expect(daylight("2027-12-22").peak).toBeCloseTo(90 - 21.25 - 23.44, 0);
  expect(daylight("2027-03-20").peak).toBeCloseTo(90 - 21.25, 0);
});

test("equinox day is about twelve hours, sun rises due east and sets due west", () => {
  const { rise, set } = daylight("2027-03-20");
  expect((set - rise) / 60).toBeCloseTo(12.1, 0);
  expect(Math.abs(sunPosition("2027-03-20", rise).azimuth - 90)).toBeLessThan(1.5);
  expect(Math.abs(sunPosition("2027-03-20", set).azimuth - 270)).toBeLessThan(1.5);
});

test("east gets morning, west gets evening, north gets none in winter", () => {
  expect(directSun("2027-12-22", "north")).toBeNull();
  const east = directSun("2027-03-20", "east");
  const west = directSun("2027-03-20", "west");
  expect(east && east.to).toBeLessThan(12.5 * 60);
  expect(west && west.from).toBeGreaterThan(12 * 60);
});

test("clock", () => {
  expect(clock(0)).toBe("12:00 am");
  expect(clock(725)).toBe("12:05 pm");
  expect(clock(1035)).toBe("5:15 pm");
});

test("light reaches furthest early for east, late for west, never for north in winter", () => {
  expect(bestLight("2027-03-20", "east")).toBeLessThan(8 * 60);
  expect(bestLight("2027-03-20", "west")).toBeGreaterThan(17 * 60);
  expect(bestLight("2027-12-22", "north")).toBeNull();
});
