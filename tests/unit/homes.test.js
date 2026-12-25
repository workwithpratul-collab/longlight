import { expect, test } from "vitest";
import { enquiryText, whatsappLink } from "../../src/domain/enquiry.js";
import { buildHomes, filterHomes } from "../../src/domain/homes.js";

const homes = buildHomes();

test("48 homes with unique numbers", () => {
  expect(homes).toHaveLength(48);
  expect(new Set(homes.map((h) => h.id)).size).toBe(48);
});

test("filters combine", () => {
  const found = filterHomes(homes, { facing: "west", maxLakh: 68, availableOnly: true });
  expect(found.length).toBeGreaterThan(0);
  expect(
    found.every((h) => h.facing === "west" && h.priceLakh <= 68 && h.status === "available"),
  ).toBe(true);
});

test("the enquiry names the exact home", () => {
  const text = enquiryText(homes[0]);
  expect(text).toContain("home 101");
  expect(text).toContain("facing west");
});

test("WhatsApp link only with a usable number", () => {
  expect(whatsappLink("", homes[0])).toBeNull();
  expect(whatsappLink("12345", homes[0])).toBeNull();
  expect(whatsappLink("javascript:alert(1)", homes[0])).toBeNull();
  const url = new URL(whatsappLink("+91 98765 43210", homes[0]) ?? "");
  expect(url.pathname).toBe("/919876543210");
  expect(url.searchParams.get("text")).toBe(enquiryText(homes[0]));
});
