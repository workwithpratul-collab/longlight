import { expect, test } from "vitest";
import { SEASONS, sidesWith } from "../../src/domain/light.js";

const on = (season, light) => sidesWith(SEASONS[season].date, light);

test("in March each side has its own light", () => {
  expect(on("equinox", "morning")).toEqual(["east"]);
  expect(on("equinox", "evening")).toEqual(["west"]);
  expect(on("equinox", "day")).toEqual(["south"]);
  expect(on("equinox", "shade")).toEqual(["north"]);
});

test("in June the midday sun passes north of Raipur, so south is shaded", () => {
  expect(on("summer", "shade")).toContain("south");
  expect(on("summer", "day")).not.toContain("south");
});

test("in December south gets sun most of the day and north gets none", () => {
  expect(on("winter", "day")).toContain("south");
  expect(on("winter", "shade")).toEqual(["north"]);
});
