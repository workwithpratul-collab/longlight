// What the sales team receives, and the evening the page ends on.
import { enquiryText } from "../domain/enquiry.js";
import { homes } from "../state.js";
import { el, make, ramp } from "./dom.js";

/** @param {boolean} still */
export function startDevelopers(still) {
  const home = homes.find((h) => h.id === "701") ?? homes[0];
  const sample = el("sample", HTMLQuoteElement);
  const text = enquiryText(home, {
    light: "Evening sun",
    visit: { day: "Sat, 16 Jan", time: "5:00 pm" },
  });
  // The whole message is always there for a screen reader; typing only uncovers it.
  const [typed, rest] = [make("span"), make("span", { class: "rest", text })];
  sample.append(typed, rest);
  /** @param {number} n */
  const show = (n) => {
    typed.textContent = text.slice(0, n);
    rest.textContent = text.slice(n);
  };
  if (still) show(text.length);
  else
    new IntersectionObserver(
      ([e], watch) => {
        if (!e.isIntersecting) return;
        watch.disconnect();
        const began = performance.now();
        const step = (/** @type {number} */ now) => {
          const n = Math.min(text.length, Math.floor((now - began) / 14));
          show(n);
          if (n < text.length) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    ).observe(sample);

  /** @type {[string,string,string,string,string][]} */
  const rows = [
    ["701", "Evening sun", "Sat, 5:00 pm", "Walked through it twice", "Call first"],
    ["1103", "Morning sun", "Sun, 7:30 am", "Compared floors 8, 9 and 11", "Call today"],
    ["Plot 8", "No light chosen", "No visit booked", "Looked at 3 corner plots", "Send plot map"],
    ["402", "Sun most of the day", "No visit booked", "Opened floor 4 once", "Follow up later"],
  ];
  el("desk", HTMLUListElement).append(
    ...rows.map(([which, light, visit, did, next]) =>
      make("li", {}, [
        make("strong", { text: which }),
        make("span", { text: light }),
        make("span", { text: did }),
        make("span", { text: visit }),
        make("b", { text: next }),
      ]),
    ),
  );
}

/** The last picture: windows light up as it comes into view. */
export function startNight() {
  const night = el("night", HTMLElement);
  const lit = el("lit", HTMLPictureElement);
  const update = () => {
    const box = night.getBoundingClientRect();
    if (box.top < innerHeight && box.bottom > 0)
      lit.style.opacity = String(ramp(-box.top / innerHeight, -0.65, -0.02));
    night.dataset.sky = box.top < innerHeight * 0.3 ? "dark" : "light";
  };
  addEventListener("scroll", update, { passive: true });
  update();
}
