// What an opened floor and a chosen home say: the way up and down, the price,
// the day's light, and the ways to act on it.
import { WHATSAPP_NUMBER } from "../config.js";
import { enquiryText, whatsappLink } from "../domain/enquiry.js";
import { LIGHTS, SEASONS } from "../domain/light.js";
import { bestLight, clock, directSun, hours } from "../domain/sun.js";
import { tourFor } from "../domain/tour.js";
import { FLOORS } from "../domain/homes.js";
import { choice, choose } from "../state.js";
import { make, svg } from "./dom.js";

/** @param {Date} d */
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const soon = new Date();
soon.setDate(soon.getDate() + 3);
let visitDay = iso(soon);
/** @type {number|null} */
let visitTime = null;
let visitHome = "";
let visitOpen = false;

/** Which floor is open, and the way up, down and out. @param {HTMLElement} bar @param {number} floor */
export function renderFloorbar(bar, floor) {
  if (!bar.childElementCount)
    bar.append(
      make("button", {
        type: "button",
        class: "plain out",
        text: "Whole building",
        onclick: () => choose({ floor: null }),
      }),
      make("div", { class: "lift" }, [
        stepper(-1),
        make("p", { class: "level" }, [
          make("span", { text: "Floor" }),
          make("span", { class: "digits", "aria-hidden": "true" }, [
            make(
              "span",
              { class: "reel" },
              Array.from({ length: FLOORS }, (_, i) => make("span", { text: String(FLOORS - i) })),
            ),
          ]),
          make("span", { class: "unseen now" }),
        ]),
        stepper(1),
      ]),
    );
  const reel = bar.querySelector(".reel");
  if (reel instanceof HTMLElement)
    reel.style.transform = `translateY(${-((FLOORS - floor) / FLOORS) * 100}%)`;
  const now = bar.querySelector(".now");
  if (now) now.textContent = String(floor);
  for (const b of bar.querySelectorAll(".lift button"))
    if (b instanceof HTMLButtonElement)
      b.disabled = floor + Number(b.value) < 1 || floor + Number(b.value) > FLOORS;
}
/** @param {1|-1} by */
const stepper = (by) =>
  make("button", {
    type: "button",
    class: by > 0 ? "up" : "down",
    value: String(by),
    "aria-label": by > 0 ? "One floor up" : "One floor down",
    onclick: () => choose({ floor: (choice.floor ?? 1) + by, home: null }),
  });

/** One day of light on a balcony, from sunrise side to sunset side. @param {ReturnType<typeof directSun>} sun @param {number|null} best */
function dial(sun, best) {
  const at = (/** @type {number} */ minutes) => {
    const a = Math.PI * (1 - (minutes - 330) / 810); // 5:30 am to 7 pm
    return [150 + 132 * Math.cos(a), 146 - 132 * Math.sin(a)].map((n) => n.toFixed(1));
  };
  const arc = (/** @type {number} */ from, /** @type {number} */ to) =>
    `M${at(from).join(" ")} A132 132 0 0 1 ${at(to).join(" ")}`;
  const box = svg("svg", { viewBox: "0 0 300 172", class: "dial", "aria-hidden": "true" });
  box.append(svg("path", { d: arc(330, 1140), class: "whole" }));
  for (const s of sun?.spans ?? [])
    box.append(svg("path", { d: arc(s.from, Math.max(s.to, s.from + 8)), class: "shine", pathLength: 1 })); // prettier-ignore
  for (const [t, text, anchor] of /** @type {[number,string,string][]} */ ([
    [360, "6 am", "start"],
    [735, "noon", "middle"],
    [1080, "6 pm", "end"],
  ])) {
    const [x, y] = at(t).map(Number);
    const [dx, dy] = { start: [16, 6], middle: [0, 26], end: [-16, 6] }[anchor] ?? [0, 0];
    box.append(svg("text", { x: x + dx, y: y + dy, "text-anchor": anchor }, text));
  }
  if (best) {
    const [cx, cy] = at(best);
    box.append(svg("circle", { cx, cy, r: 10 }));
    box.append(svg("text", { x: 150, y: 108, "text-anchor": "middle", class: "best" }, clock(best)));
    box.append(svg("text", { x: 150, y: 130, "text-anchor": "middle" }, "best light"));
  } else box.append(svg("text", { x: 150, y: 116, "text-anchor": "middle", class: "best" }, "Shade")); // prettier-ignore
  return box;
}

/** @param {HTMLElement} panel @param {import("../domain/homes.js").Home} home */
export function renderHome(panel, home) {
  const season = SEASONS[choice.season];
  const sun = directSun(season.date, home.facing);
  const best = bestLight(season.date, home.facing);
  if (visitHome !== home.id) {
    visitHome = home.id;
    visitTime = best ? Math.min(1080, Math.max(420, Math.round(best / 30) * 30)) : 660;
  }
  const wish = () => ({
    light: LIGHTS.find((l) => l.id === choice.light)?.label,
    visit: {
      day: new Date(`${visitDay}T12:00`).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
      time: clock(visitTime ?? 660),
    },
  });

  const day = make("input", {
    type: "date",
    value: visitDay,
    min: iso(new Date()),
    "aria-label": "Visit date",
  });
  const time = make(
    "select",
    { "aria-label": "Visit time" },
    Array.from({ length: 23 }, (_, i) => 420 + i * 30).map((t) =>
      make("option", { value: String(t), selected: t === visitTime, text: clock(t) }),
    ),
  );
  const message = make("p", { class: "message", text: enquiryText(home, wish()) });
  const status = make("p", { class: "note", role: "status" });
  const inside = Boolean(choice.inside);
  const link = whatsappLink(WHATSAPP_NUMBER, home, wish());
  const send = link
    ? make("a", {
        class: "go",
        href: link,
        target: "_blank",
        rel: "noopener",
        text: "Ask on WhatsApp",
      })
    : make("button", {
        type: "button",
        class: "go",
        text: "Copy this enquiry",
        onclick: async () => {
          try {
            await navigator.clipboard.writeText(message.textContent ?? "");
            status.textContent = "Enquiry copied. Paste it into WhatsApp or email.";
          } catch {
            status.textContent =
              "Copying is blocked in this browser. Select the message and copy it.";
          }
        },
      });
  const update = () => {
    if (day.value) visitDay = day.value;
    visitTime = Number(time.value);
    message.textContent = enquiryText(home, wish());
    if (send instanceof HTMLAnchorElement)
      send.href = whatsappLink(WHATSAPP_NUMBER, home, wish()) ?? "";
  };
  day.addEventListener("change", update);
  time.addEventListener("change", update);

  const tour = tourFor(home.beds);
  const visit = make("details", { class: "visit", open: visitOpen }, [
    make("summary", { text: "Book a visit" }),
    make("p", {
      class: "note",
      text: best
        ? "The time is set to when this home gets its best light."
        : "This side stays in the shade, so any time shows it as it is.",
    }),
    make("div", { class: "when" }, [day, time]),
    message,
    send,
  ]);
  visit.addEventListener("toggle", () => (visitOpen = visit.open));

  panel.replaceChildren(
    make("div", { class: "head" }, [
      make("h2", { text: `Home ${home.id}`, tabindex: "-1" }),
      make("button", {
        type: "button",
        class: "close",
        "aria-label": inside ? "Close" : `Back to floor ${home.floor}`,
        onclick: () => {
          if (!inside) return choose({ home: null });
          panel.dataset.asked = "no";
          panel.hidden = true;
        },
      }),
    ]),
    make("p", { class: "price", text: `₹${home.priceLakh} lakh` }),
    make("p", {
      text: `${home.beds} bedrooms, ${home.areaSqft.toLocaleString("en-IN")} sq ft, floor ${home.floor} of ${FLOORS}`,
    }),
    ...(inside
      ? []
      : [
          make("button", {
            type: "button",
            class: "go walk-in",
            text: tour.home === home.id ? "Walk inside" : `Walk inside home ${tour.home}`,
            onclick: () => choose({ inside: tour.home }),
          }),
          ...(tour.home === home.id
            ? []
            : [make("p", { class: "note", text: "Same plan, already furnished." })]),
        ]),
    dial(sun, best),
    make("p", {
      class: "hours",
      text: sun
        ? `Sun on the ${home.facing} balcony, ${hours(sun.spans)}.`
        : `The ${home.facing} balcony stays out of direct sun.`,
    }),
    visit,
    make("button", {
      type: "button",
      class: "plain share",
      text: "Send this home to family",
      onclick: async () => {
        const link = `${location.origin}${location.pathname}#home-${home.id}`;
        try {
          if (navigator.canShare?.({ url: link }) && matchMedia("(pointer: coarse)").matches)
            await navigator.share({ url: link, text: `Home ${home.id} at Longlight` });
          else {
            await navigator.clipboard.writeText(link);
            status.textContent = "Link copied. It opens straight on this home.";
          }
        } catch {
          status.textContent = `Copy this link: ${link}`;
        }
      },
    }),
    status,
    make("p", {
      class: "note",
      text: `Sun hours for ${season.long}. The pictures show 24 December. Sample layout and price.`,
    }),
  );
  if (panel.dataset.home !== home.id) panel.scrollTop = 0;
  panel.dataset.home = home.id;
}
