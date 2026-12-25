// The side panel: the homes on an opened floor, then one home and the ways to
// act on it.
import { WHATSAPP_NUMBER } from "../config.js";
import { enquiryText, whatsappLink } from "../domain/enquiry.js";
import { LIGHTS, SEASONS } from "../domain/light.js";
import { bestLight, clock, directSun, hours } from "../domain/sun.js";
import { tourFor } from "../domain/tour.js";
import { FLOORS } from "../domain/homes.js";
import { choice, choose, homes } from "../state.js";
import { facts, make } from "./dom.js";

/** @param {Date} d */
const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const soon = new Date();
soon.setDate(soon.getDate() + 3);
let visitDay = iso(soon);
/** @type {number|null} */
let visitTime = null;
let visitHome = "";

/** @param {HTMLElement} panel @param {number} floor */
export function renderFloor(panel, floor) {
  const here = homes.filter((h) => h.floor === floor);
  const free = here.filter((h) => h.status === "available").length;
  /** @param {number} to @param {string} text */
  const step = (to, text) =>
    make("button", {
      type: "button",
      class: "plain",
      disabled: to < 1 || to > FLOORS,
      text,
      onclick: () => choose({ floor: to, home: null }),
    });
  panel.replaceChildren(
    make("div", { class: "head" }, [
      make("h2", { text: `Floor ${floor}`, tabindex: "-1" }),
      make("button", {
        type: "button",
        class: "plain",
        text: "Back to the tower",
        onclick: () => choose({ floor: null }),
      }),
    ]),
    make("p", { text: free ? `${free} of 4 homes free. Tap one.` : "All four are taken." }),
    make(
      "div",
      { class: "four" },
      here.map((h) =>
        make(
          "button",
          {
            type: "button",
            disabled: h.status !== "available",
            onclick: () => choose({ home: h.id }),
          },
          [
            make("strong", { text: h.id }),
            make("span", { text: `${h.beds} bedrooms, ${h.facing}` }),
            make("span", {
              text:
                h.status === "available"
                  ? `₹${h.priceLakh} lakh`
                  : h.status === "sold"
                    ? "Sold"
                    : "On hold",
            }),
          ],
        ),
      ),
    ),
    make("div", { class: "steps" }, [
      step(floor + 1, "One floor up"),
      step(floor - 1, "One floor down"),
    ]),
  );
  panel.scrollTop = 0;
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
  // One blue button at a time: walking in comes first, then the visit.
  const inside = Boolean(choice.inside);
  const link = whatsappLink(WHATSAPP_NUMBER, home, wish());
  const send = link
    ? make("a", {
        class: inside ? "go" : "plain",
        href: link,
        target: "_blank",
        rel: "noopener",
        text: "Ask on WhatsApp",
      })
    : make("button", {
        type: "button",
        class: inside ? "go" : "plain",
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
  panel.replaceChildren(
    make("div", { class: "head" }, [
      make("h2", { text: `Home ${home.id}`, tabindex: "-1" }),
      make("button", {
        type: "button",
        class: "plain",
        text: inside ? "Close" : `All of floor ${home.floor}`,
        onclick: () => {
          if (!inside) return choose({ home: null });
          panel.dataset.asked = "no";
          panel.hidden = true;
        },
      }),
    ]),
    make("p", {
      class: "hours",
      text: sun
        ? `Sun on the ${home.facing} balcony, ${hours(sun.spans)}.`
        : `The ${home.facing} balcony stays out of direct sun.`,
    }),
    facts([
      ["Floor", `${home.floor} of 12`],
      ["Size", `${home.beds} bedrooms, ${home.areaSqft.toLocaleString("en-IN")} sq ft`],
      ["Price", `₹${home.priceLakh} lakh`],
    ]),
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
            : [
                make("p", {
                  class: "note",
                  text: "Same plan as this home. It's the one furnished to walk through.",
                }),
              ]),
        ]),
    make("fieldset", { class: "visit" }, [
      make("legend", { text: best ? "Visit when the light is best" : "Book a visit" }),
      day,
      time,
    ]),
    make("div", { class: "actions" }, [
      send,
      make("button", {
        type: "button",
        class: "plain",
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
    ]),
    status,
    message,
    make("p", {
      class: "note",
      text: `Sun hours for ${season.long}. The pictures show 24 December. Sample layout and price.`,
    }),
  );
  panel.scrollTop = 0;
}
