import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** @param {import("@playwright/test").Page} page */
async function reachTheTower(page) {
  await page.getByRole("button", { name: "Explore" }).click();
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

/** @param {import("@playwright/test").Page} page @param {string} light @param {string} [month] */
async function pickLight(page, light, month) {
  await page.locator("#light-now").click();
  if (month) await page.locator("#season").getByRole("button", { name: month }).click();
  await page.locator("#lights").getByRole("button", { name: light }).click();
}

test("nothing moves until Explore is pressed, then the drop ends at the building", async ({
  page,
}) => {
  await expect(page.locator("#name")).toBeVisible();
  await expect(page.locator("#top")).toBeHidden();
  await page.mouse.move(200, 300);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(3000);
  await expect(page.locator("#stage")).toHaveAttribute("data-view", "sky");
  await expect(page.locator("#film")).not.toHaveClass(/on/);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await page.getByRole("button", { name: "Explore" }).click();
  await expect(page.locator("#film")).toHaveClass(/on/, { timeout: 20000 });
  await arrived(page, "tower");
  await expect(page.locator("#top")).toBeVisible();
});

test("choose a light, open the home, get an enquiry with the light and visit time", async ({
  page,
}) => {
  await reachTheTower(page);
  await pickLight(page, "Evening sun");
  await expect(page.locator("#light-menu")).toBeHidden();
  await expect(page.locator("#found")).toContainText("face west");
  await page.locator("#found").getByRole("button").click();
  await arrived(page, "floor");
  await expect(page.locator("#panel h2")).toHaveText("Home 701");
  await expect(page.locator("#panel")).toContainText("Sun on the west balcony");
  await page.locator(".visit summary").click();
  await expect(page.locator(".message")).toContainText("I'm looking for: evening sun.");
  await page.getByLabel("Visit time").selectOption("1020");
  await expect(page.locator(".message")).toContainText("at 5:00 pm");
  await page.keyboard.press("Escape");
  await expect(page.locator("#panel")).toBeHidden();
  await page.keyboard.press("Escape");
  await arrived(page, "tower");
});

test("the light follows the month: south is shaded in June", async ({ page }) => {
  await reachTheTower(page);
  await pickLight(page, "Mostly shade", "June");
  await expect(page.locator("#found")).toContainText("south");
  await page.locator("#light-now").click();
  await page.getByRole("button", { name: "Clear this choice" }).click();
  await expect(page.locator("#found")).toBeEmpty();
  await expect(page.locator("#light-name")).toHaveText("Choose your light");
});

/** The middle of a floor on screen, from the page's own drawing. @param {import("@playwright/test").Page} page */
const box = async (page) => {
  const b = await page.locator("#scene").boundingBox();
  if (!b) throw new Error("no building");
  return b;
};

test("clicking the building opens a floor, and the name brings the whole building back", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "phones have their own test below");
  await reachTheTower(page);
  const b = await box(page);
  await page.mouse.move(b.width / 2, b.height * 0.5);
  await expect(page.locator("#count")).toHaveCSS("opacity", "1");
  await page.mouse.click(b.width / 2, b.height * 0.5);
  await arrived(page, "floor");
  const floor = Number(await page.locator("#floorbar .now").textContent());
  await page.getByRole("button", { name: "One floor up" }).click();
  await expect(page.locator("#floorbar .now")).toHaveText(String(floor + 1));
  await page.locator("#home").click();
  await arrived(page, "tower");
  await expect(page.locator("#floorbar")).toBeHidden();
});

test("the links come out only when the pointer is near them", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones use the menu");
  await reachTheTower(page);
  const link = page.locator("#nav a").first();
  await page.mouse.move(400, 400);
  await expect(link).toHaveCSS("opacity", "0");
  await page.mouse.move(700, 30);
  await expect(link).toHaveCSS("opacity", "1");
});

test("a thumb holds, slides and lets go to open a floor; sideways turns; a swipe scrolls", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "for touch screens");
  await reachTheTower(page);
  const b = await box(page);
  const session = await page.context().newCDPSession(page);
  /** @param {"touchStart"|"touchMove"|"touchEnd"} type @param {number} [x] @param {number} [y] */
  const touch = (type, x = 0, y = 0) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] }); // prettier-ignore
  const [x, y] = [b.width / 2, b.height * 0.6];

  await touch("touchStart", x + 80, y);
  for (let i = 1; i <= 10; i++) await touch("touchMove", x + 80 - i * 14, y);
  await touch("touchEnd");
  await expect(page.locator("#stage")).toHaveAttribute("data-view", "tower");

  await touch("touchStart", x, y);
  await expect(page.locator("body")).toHaveClass(/sliding/);
  for (let i = 1; i <= 10; i++) await touch("touchMove", x, y - i * 12);
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await touch("touchEnd");
  await arrived(page, "floor");
  await page.locator("#home").tap();
  await arrived(page, "tower");

  await touch("touchStart", x, y);
  for (let i = 1; i <= 8; i++) await touch("touchMove", x, y - i * 40);
  await touch("touchEnd");
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
});

test("the menu opens, closes with Escape, and goes to a section", async ({ page, isMobile }) => {
  await reachTheTower(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.locator("#menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu")).toBeHidden();
  await expect(page.locator("#burger")).toBeFocused();
  if (!isMobile) return;
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.locator("#menu").getByRole("link", { name: "Plots" }).click();
  await expect(page.locator("#plots")).toBeInViewport({ ratio: 0.8, timeout: 15000 });
});

test("scrolling moves the day: east first, west later, lights at night", async ({ page }) => {
  await reachTheTower(page);
  /** @param {number} share */
  const at = (share) =>
    page.evaluate((k) => {
      const day = /** @type {HTMLElement} */ (document.querySelector("#list"));
      scrollTo(0, day.offsetTop + k * (day.offsetHeight - innerHeight));
    }, share);
  await at(0.12);
  await expect(page.locator('#floors [value="703"]')).toHaveClass(/sunny/);
  await expect(page.locator('#floors [value="701"]')).not.toHaveClass(/sunny/);
  await at(0.8);
  await expect(page.locator('#floors [value="701"]')).toHaveClass(/sunny/);
  await expect(page.locator('#floors [value="703"]')).not.toHaveClass(/sunny/);
  await at(1);
  await expect(page.locator("#list")).toHaveAttribute("data-sky", "dark");
  await page.waitForTimeout(1200);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
});

test("walk inside, look around, change the light, go to another room, leave", async ({ page }) => {
  test.setTimeout(150000);
  await reachTheTower(page);
  await page.locator('#rail button[value="7"]').press("Enter");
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
  const kitchen = page.locator("#rooms").getByRole("button", { name: "Kitchen" });
  await kitchen.click();
  await expect(kitchen).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Book a visit" }).click();
  await expect(page.locator("#panel h2")).toHaveText("Home 701");
  await expect(page.locator(".message")).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.locator("#panel")).toBeHidden();
  await page.getByRole("button", { name: "Back to the floor" }).click();
  await arrived(page, "floor");
});

test("from inside a home, the name goes straight to the whole building", async ({ page }) => {
  test.setTimeout(150000);
  await page.goto("./#home-701");
  await page.reload();
  await arrived(page, "floor");
  await page.getByRole("button", { name: "Walk inside" }).click();
  await arrived(page, "inside");
  await page.locator("#home").click();
  await arrived(page, "tower");
  await expect(page.locator("#panel")).toBeHidden();
});

test("plots and the list work from the keyboard", async ({ page }) => {
  await reachTheTower(page);
  await page.getByRole("button", { name: /^Plot 5,/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#plot")).toContainText("Plot 5");
  await page.getByRole("button", { name: "Next plot" }).press("Enter");
  await expect(page.locator("#plot")).not.toContainText("Plot 5");
  await page.locator('#floors [value="703"]').focus();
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
  /** @type {string[]} */
  const paths = [];
  for (const s of ["wide", "tall"]) {
    paths.push(`film/drop-${s}.mp4`, `film/drop-${s}.webp`, `film/clouds-${s}.webp`, `film/rise-${s}.mp4`, `film/rise-${s}.webp`); // prettier-ignore
    for (const h of [701, 703]) paths.push(`film/walk-${h}-${s}.mp4`, `film/walk-${h}-${s}-back.mp4`); // prettier-ignore
    for (const t of [1030, 1095]) paths.push(`day/${s}/${t}.webp`);
    paths.push(`day/sky-${s}.webp`);
    for (const t of [440, 720, 1005, 1095]) {
      paths.push(`turn/${s}/${t}.bin`);
      for (let i = 0; i < 144; i += 2) paths.push(`turn/${s}/${t}/${i}.webp`);
    }
    for (let f = 1; f <= 12; f++) {
      const n = String(f).padStart(2, "0");
      paths.push(`film/lift/${s}/${n}.mp4`, `film/lift/${s}/${n}-back.mp4`);
      for (const t of [440, 630, 1005, 1095]) paths.push(`open/${s}/${n}-${t}.webp`);
    }
  }
  for (const p of paths) {
    const reply = await request.head(p);
    expect(reply.headers()["content-type"], p).toMatch(/image\/webp|video\/mp4|octet-stream/);
  }
});

test("no accessibility problems, no sideways scroll", async ({ page }) => {
  await reachTheTower(page);
  await pickLight(page, "Morning sun");
  await page.waitForTimeout(1200);
  const scan = async () =>
    (await new AxeBuilder({ page }).analyze()).violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`,
    );
  expect(await scan()).toEqual([]);
  await page.locator("#found button").click();
  await arrived(page, "floor");
  await page.waitForTimeout(900); // controls fade in
  expect(await scan()).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });
  test("everything is still there, without the films", async ({ page }) => {
    await arrived(page, "tower");
    await pickLight(page, "Morning sun");
    await page.locator("#found button").click();
    await arrived(page, "floor");
    await expect(page.locator("#panel")).toContainText("east balcony");
    expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  });
});
