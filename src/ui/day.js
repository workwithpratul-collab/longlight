// All 48 homes as one wall of windows. Scrolling moves the clock from dawn to
// night, and each window lights up while the sun is on it.
import { SEASONS } from "../domain/light.js";
import { clock, directSun, sunPosition } from "../domain/sun.js";
import { choice, homes, onChoice } from "../state.js";
import { el, make, press } from "./dom.js";

/** The sun reaches the sides in this order. @type {import("../domain/sun.js").Facing[]} */
const SIDES = ["east", "south", "west", "north"];
const [DAWN, NIGHT] = [370, 1160];
/** The sky through the day: the hour, then its colour high up, in the middle and low down. */
const SKY = /** @type {[number, number[], number[], number[]][]} */ ([
  [370, [146, 181, 203], [214, 222, 219], [246, 214, 180]],
  [460, [137, 187, 220], [206, 225, 234], [243, 235, 222]],
  [720, [122, 181, 222], [186, 216, 235], [226, 240, 246]],
  [960, [138, 186, 215], [226, 230, 222], [248, 229, 196]],
  [1050, [142, 180, 202], [238, 220, 190], [249, 197, 134]],
  [1095, [46, 74, 92], [104, 112, 112], [196, 142, 100]],
  [1130, [17, 34, 45], [28, 50, 62], [50, 77, 92]],
  [1160, [13, 27, 36], [21, 40, 51], [33, 56, 69]],
]);

/** @param {{open: (home:string) => void}} to */
export function startDay({ open }) {
  const section = el("list", HTMLElement);
  const pin = el("day-pin", HTMLDivElement);
  const face = el("day-clock", HTMLParagraphElement);
  const said = el("day-said", HTMLParagraphElement);
  const sun = el("sun", HTMLSpanElement);
  const beds = el("beds", HTMLDivElement);
  const holder = el("floors", HTMLDivElement);
  const touch = matchMedia("(pointer: coarse)").matches;
  let wanted = 0;
  let minute = -1;
  let around = "";

  /** @type {{home: import("../domain/homes.js").Home, button: HTMLButtonElement}[]} */
  const windows = [];
  holder.append(
    make("div", { class: "row names", "aria-hidden": "true" }, [
      make("span"),
      ...SIDES.map((s) => make("span", { text: s[0].toUpperCase() + s.slice(1) })),
    ]),
  );
  for (let floor = 12; floor >= 1; floor--)
    holder.append(
      make(
        "div",
        { class: "row", role: "group", "aria-label": `Floor ${floor}`, style: `--i:${12 - floor}` },
        [
          make("span", { text: String(floor), "aria-hidden": "true" }),
          ...SIDES.map((side) => {
            const home = homes.find((h) => h.floor === floor && h.facing === side);
            if (!home) return make("span");
            const free = home.status === "available";
            const about = `Home ${home.id}, ${home.beds} bedrooms, ${side}, ₹${home.priceLakh} lakh`;
            const button = make(
              "button",
              {
                type: "button",
                value: home.id,
                disabled: !free,
                "aria-label": free ? about : `Home ${home.id}, ${home.status === "sold" ? "sold" : "on hold"}`, // prettier-ignore
                "aria-pressed": "false",
                onclick: () => open(home.id),
                onpointerenter: (e) =>
                  e instanceof PointerEvent &&
                  e.pointerType === "mouse" &&
                  (said.textContent = `${about}.`),
                onfocus: () => (said.textContent = `${about}.`),
                onpointerleave: () => (said.textContent = around),
                onblur: () => (said.textContent = around),
              },
              [make("span", { text: home.id })],
            );
            windows.push({ home, button });
            return button;
          }),
        ],
      ),
    );

  beds.append(
    ...[
      ["0", "All"],
      ["2", "2 bedrooms"],
      ["3", "3 bedrooms"],
    ].map(([value, text]) =>
      make("button", {
        type: "button",
        value,
        text,
        "aria-pressed": String(value === "0"),
        onclick: () => {
          wanted = Number(value);
          press(beds, value);
          for (const { home, button } of windows)
            button.classList.toggle("other", wanted > 0 && home.beds !== wanted);
          paint(true);
        },
      }),
    ),
  );

  /** @param {number[]} a @param {number[]} b @param {number} t */
  const mix = (a, b, t) => `rgb(${a.map((n, i) => Math.round(n + (b[i] - n) * t)).join(" ")})`;

  /** @param {boolean} [force] */
  function paint(force) {
    const box = section.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) return;
    const share = Math.max(0, Math.min(1, -box.top / Math.max(1, box.height - innerHeight)));
    const t = Math.round((DAWN + (NIGHT - DAWN) * share) / 5) * 5;
    if (t === minute && !force) return;
    minute = t;
    const date = SEASONS[choice.season].date;
    face.textContent = clock(t);
    const i = Math.max(
      0,
      SKY.findLastIndex((s) => s[0] <= t),
    );
    const [from, to] = [SKY[i], SKY[Math.min(i + 1, SKY.length - 1)]];
    const k = to === from ? 0 : (t - from[0]) / (to[0] - from[0]);
    pin.style.setProperty("--high", mix(from[1], to[1], k));
    pin.style.setProperty("--mid", mix(from[2], to[2], k));
    pin.style.setProperty("--low", mix(from[3], to[3], k));
    const dark = t > 1082;
    section.dataset.sky = dark ? "dark" : "light";
    // The arc in the page is a parabola; the sun rides on it.
    const x = (t - 385) / (1055 - 385);
    sun.style.left = `${x * 100}%`;
    sun.style.top = `${(1 - 4 * x * (1 - x)) * 100}%`;
    sun.classList.toggle("down", sunPosition(date, t).altitude < 0);
    const shining = SIDES.filter((s) =>
      directSun(date, s)?.spans.some((p) => t >= p.from && t <= p.to),
    );
    let free = 0;
    for (const { home, button } of windows) {
      const on = shining.includes(home.facing);
      button.classList.toggle("sunny", on);
      if (on && !button.disabled && !button.classList.contains("other")) free++;
    }
    around = shining.length
      ? `Sun on ${shining.join(" and ")}. ${free} of these homes are free.`
      : dark
        ? "After dark. Every free home has its lights on."
        : "The sun is low. No side gets it directly yet.";
    if (t > 1000 && !shining.length && !dark) around = "The sun is leaving the walls.";
    if (!holder.contains(document.activeElement) && (touch || !holder.matches(":hover"))) said.textContent = around; // prettier-ignore
  }
  addEventListener("scroll", () => paint(), { passive: true });
  addEventListener("resize", () => paint());
  onChoice((c) => {
    if ("home" in c) press(holder, choice.home);
    if ("season" in c) paint(true);
  });
  face.textContent = clock(DAWN);
  paint(true);
}
