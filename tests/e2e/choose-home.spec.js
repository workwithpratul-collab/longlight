import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** @param {import("@playwright/test").Page} page */
async function reachTheTower(page) {
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(page.locator("#stage")).toHaveAttribute("data-view", "tower");
}
/** @param {import("@playwright/test").Page} page @param {string} view */
const arrived = (page, view) =>
  expect(page.locator("#stage")).toHaveAttribute("data-view", view, { timeout: 25000 });

/** @type {string[]} */
let errors = [];
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  await page.goto("./");
});
test.afterEach(() => expect(errors).toEqual([]));

test("the drop starts by itself, shows only the name, and ends at the tower", async ({ page }) => {
  await expect(page.locator("#name")).toBeVisible();
  await expect(page.locator("#top")).toBeHidden();
  await page.mouse.wheel(0, 200);
  await expect(page.locator("#film")).toHaveClass(/on/, { timeout: 20000 });
  await arrived(page, "tower");
  await expect(page.locator("#top")).toBeVisible();
  await expect(page.locator("#time")).toHaveText("7:20 am");
});

test("choose a light, open the home, get an enquiry with the light and visit time", async ({
  page,
}) => {
  await reachTheTower(page);
  await page.locator("#lights").getByRole("button", { name: "Evening sun" }).click();
  await expect(page.locator("#found")).toContainText("facing west");
  await expect(page.locator("#time")).toHaveText(/^4:\d\d pm$/);
  await page.locator("#found").getByRole("button").click();
  await arrived(page, "floor");
  await expect(page.locator("#panel h2")).toHaveText("Home 701");
  await expect(page.locator("#panel")).toContainText("Sun on the west balcony");
  await expect(page.locator(".message")).toContainText("I'm looking for: evening sun.");
  await page.getByLabel("Visit time").selectOption("1020");
  await expect(page.locator(".message")).toContainText("at 5:00 pm");
  await page.keyboard.press("Escape");
  await expect(page.locator("#panel h2")).toHaveText("Floor 7");
  await page.keyboard.press("Escape");
  await arrived(page, "tower");
  await expect(page.locator("#panel")).toBeHidden();
});

test("the light follows the month: south is shaded in June", async ({ page, isMobile }) => {
  test.skip(isMobile, "months are hidden on phones");
  await reachTheTower(page);
  await page.getByRole("button", { name: "June" }).click();
  await page.locator("#lights").getByRole("button", { name: "Mostly shade" }).click();
  await expect(page.locator("#found")).toContainText("south");
});

test("tapping a floor of the tower lifts it open", async ({ page }) => {
  await reachTheTower(page);
  const band = await page.locator('.band[data-floor="9"] polygon').first().boundingBox();
  if (!band) throw new Error("no floor to tap");
  await page.mouse.click(band.x + band.width * 0.4, band.y + band.height * 0.5);
  await arrived(page, "floor");
  await expect(page.locator("#panel h2")).toHaveText("Floor 9");
  await page.getByRole("button", { name: "One floor up" }).click();
  await expect(page.locator("#panel h2")).toHaveText("Floor 10");
});

test("walk inside, look around, change the light, go to another room, leave", async ({ page }) => {
  test.setTimeout(120000);
  await reachTheTower(page);
  await page.getByRole("button", { name: /^Floor 7 / }).click();
  await arrived(page, "floor");
  await page.locator(".tag", { hasText: "701" }).click();
  await page.getByRole("button", { name: "Walk inside" }).click();
  await arrived(page, "inside");
  const cone = page.locator(".cone");
  const before = await cone.getAttribute("transform");
  await page.locator("#tour").press("ArrowRight");
  await expect(cone).not.toHaveAttribute("transform", before ?? "");
  await page.getByRole("button", { name: "Night" }).click();
  await expect(page.getByRole("button", { name: "Night" })).toHaveAttribute("aria-pressed", "true");
  await page.locator("#rooms").getByRole("button", { name: "Kitchen" }).click();
  await expect(
    page.locator("#rooms").getByRole("button", { name: "Kitchen" }),
  ).toHaveAttribute("aria-pressed", "true"); // prettier-ignore
  await page.getByRole("button", { name: "Book a visit" }).click();
  await expect(page.locator("#panel h2")).toHaveText("Home 701");
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.locator("#panel")).toBeHidden();
  await page.getByRole("button", { name: "Back to the floor" }).click();
  await arrived(page, "floor");
});

test("plots and the list work from the keyboard", async ({ page }) => {
  await reachTheTower(page);
  await page.getByRole("button", { name: /^Plot 5,/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#plot")).toContainText("Plot 5");
  await page.locator("#floors").getByRole("button", { name: /^703/ }).focus();
  await page.keyboard.press("Enter");
  await arrived(page, "floor");
  await expect(page.locator("#panel h2")).toHaveText("Home 703");
});

test("a link to a home opens that home", async ({ page }) => {
  await page.goto("./#home-703");
  await page.reload();
  await arrived(page, "floor");
  await expect(page.locator("#panel h2")).toHaveText("Home 703");
});

test("every picture and film the page can ask for exists", async ({ request }) => {
  const paths = ["day/aerial.webp"];
  for (const s of ["wide", "tall"]) {
    paths.push(`film/drop-${s}.mp4`, `film/drop-${s}.webp`);
    for (const h of [701, 703]) paths.push(`film/walk-${h}-${s}.mp4`, `film/walk-${h}-${s}-back.mp4`); // prettier-ignore
    for (const t of [410, 440, 540, 630, 720, 900, 1005, 1030, 1055, 1095]) paths.push(`day/${s}/${t}.webp`); // prettier-ignore
    for (let f = 1; f <= 12; f++) {
      const n = String(f).padStart(2, "0");
      paths.push(`film/lift/${s}/${n}.mp4`, `film/lift/${s}/${n}-back.mp4`);
      for (const t of [440, 630, 1005, 1095]) paths.push(`open/${s}/${n}-${t}.webp`);
    }
  }
  for (const p of paths) {
    const reply = await request.head(p);
    expect(reply.headers()["content-type"], p).toMatch(/image\/webp|video\/mp4/);
  }
});

test("no accessibility problems, no sideways scroll", async ({ page }) => {
  await reachTheTower(page);
  await page.locator("#lights button").first().click();
  await page.waitForTimeout(1200);
  const scan = async () =>
    (await new AxeBuilder({ page }).analyze()).violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`,
    );
  expect(await scan()).toEqual([]);
  await page.locator("#found button").click();
  await arrived(page, "floor");
  expect(await scan()).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("everything is still there, without the films", async ({ page }) => {
    await arrived(page, "tower");
    await page.locator("#lights").getByRole("button", { name: "Morning sun" }).click();
    await page.locator("#found button").click();
    await arrived(page, "floor");
    await expect(page.locator("#panel")).toContainText("east balcony");
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  });
});
