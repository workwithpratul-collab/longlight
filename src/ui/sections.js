// The calmer half of the page: the list, plots, developers.
import { enquiryText } from "../domain/enquiry.js";
import { PLOTS, plots } from "../domain/plots.js";
import { AERIAL, project } from "../scene/camera.js";
import { choice, choose, homes, onChoice } from "../state.js";
import { el, facts, make, press, ramp, svg } from "./dom.js";

/** Plots drawn over the aerial picture, through the camera that took it. */
export function startPlots() {
  const info = el("plot", HTMLDivElement);
  const { width, height } = AERIAL;
  /** @param {number} x @param {number} y */
  const at = (x, y) => {
    const [u, v] = project(AERIAL, [x, y, 0]);
    return [u * width, v * height];
  };
  const map = svg("svg", {
    viewBox: `${width * 0.22} ${height * 0.2} ${width * 0.56} ${height * 0.76}`,
    preserveAspectRatio: "xMidYMid slice",
    role: "group",
    "aria-label": "24 plots, seen from the air",
  });
  map.append(svg("image", { href: `${import.meta.env.BASE_URL}day/aerial.webp`, width, height }));
  const groups = plots.map((plot) => {
    const s = PLOTS.find((x) => x.id === plot.id);
    if (!s) throw new Error(`No shape for ${plot.id}`);
    const corners = [at(s.x0, s.y0), at(s.x1, s.y0), at(s.x1, s.y1), at(s.x0, s.y1)];
    const [cx, cy] = [0, 1].map((k) => corners.reduce((sum, c) => sum + c[k], 0) / 4);
    const g = svg("g", {
      role: "button",
      tabindex: 0,
      "aria-label": `Plot ${plot.id.slice(1)}, ${plot.status}, faces ${plot.facing}`,
      "aria-pressed": "false",
    });
    g.append(
      svg("polygon", { points: corners.map((c) => c.join(",")).join(" ") }),
      svg("circle", { cx, cy: cy - 14, r: 13 }),
      svg("text", { x: cx, y: cy - 8.5, "text-anchor": "middle" }, plot.id.slice(1)),
    );
    if (plot.status === "sold") g.setAttribute("class", "sold");
    const pick = () => choose({ plot: plot.id });
    g.addEventListener("click", pick);
    g.addEventListener("keydown", (e) => {
      if (e instanceof KeyboardEvent && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        pick();
      }
    });
    map.append(g);
    return { plot, g };
  });
  el("map", HTMLDivElement).replaceChildren(map);

  const show = () => {
    const chosen = groups.find((x) => x.plot.id === choice.plot);
    for (const { plot, g } of groups) {
      const on = plot.id === choice.plot;
      g.setAttribute("aria-pressed", String(on));
    }
    if (!chosen) return info.replaceChildren(make("p", { text: "Faded plots are sold." }));
    const p = chosen.plot;
    info.replaceChildren(
      make("h3", { text: `Plot ${p.id.slice(1)}${p.status === "sold" ? ", sold" : ""}` }),
      facts([
        ["Size", `${p.widthM} × ${p.depthM} m, ${p.areaSqft.toLocaleString("en-IN")} sq ft`],
        ["Faces", `${p.facing}${p.corner ? ", corner plot" : ""}`],
        ["Road", `${p.roadM} metres wide`],
        ["Park", `about ${p.parkM} metres away`],
        ["Price", `₹${p.priceLakh} lakh (sample)`],
      ]),
    );
  };
  onChoice((c) => "plot" in c && show());
  show();
}

export function startList() {
  const holder = el("floors", HTMLDivElement);
  for (let floor = 12; floor >= 1; floor--)
    holder.append(
      make("div", { class: "row" }, [
        make("span", { text: `Floor ${floor}` }),
        ...homes
          .filter((h) => h.floor === floor)
          .map((h) =>
            make(
              "button",
              {
                type: "button",
                value: h.id,
                disabled: h.status !== "available",
                "aria-pressed": "false",
                onclick: () => {
                  el("stage", HTMLElement).scrollIntoView();
                  choose({ home: h.id });
                },
              },
              [
                h.id,
                make("small", { text: h.facing }),
                make("small", { text: `₹${h.priceLakh} lakh` }),
                ...(h.status === "available"
                  ? []
                  : [
                      make("span", {
                        class: "unseen",
                        text: h.status === "sold" ? "sold" : "on hold",
                      }),
                    ]),
              ],
            ),
          ),
      ]),
    );
  onChoice((c) => "home" in c && press(holder, choice.home));
}

export function startDevelopers() {
  const home = homes.find((h) => h.id === "701") ?? homes[0];
  el("sample", HTMLQuoteElement).textContent = enquiryText(home, {
    light: "Evening sun",
    visit: { day: "Sat, 16 Jan", time: "5:00 pm" },
  });
  /** @type {[string,string,string,string,string][]} */
  const rows = [
    ["701", "Evening sun", "Sat, 5:00 pm", "Walked through it twice", "Call first"],
    ["1103", "Morning sun", "Sun, 7:30 am", "Compared floors 8, 9 and 11", "Call today"],
    ["Plot 8", "None", "Not booked", "Looked at 3 corner plots", "Send plot map"],
    ["402", "Sun most of the day", "Not booked", "Opened floor 4 once", "Follow up later"],
  ];
  const head = ["Home", "Light they want", "Visit", "What they did", "Next step"];
  el("desk", HTMLDivElement).append(
    make("table", {}, [
      make("thead", {}, [
        make(
          "tr",
          {},
          head.map((t) => make("th", { scope: "col", text: t })),
        ),
      ]),
      make(
        "tbody",
        {},
        rows.map((r) =>
          make(
            "tr",
            {},
            r.map((t) => make("td", { text: t })),
          ),
        ),
      ),
    ]),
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
  };
  addEventListener("scroll", update, { passive: true });
  update();
}
