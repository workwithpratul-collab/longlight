// The ground from the air. The camera rises, the plots are drawn on the land,
// and the chosen one stands in a column of light.
import { PLOTS, plots } from "../domain/plots.js";
import { project, SKY } from "../scene/camera.js";
import { url } from "../scene/pictures.js";
import { choice, choose, onChoice } from "../state.js";
import { el, facts, make, svg } from "./dom.js";

const TALL = 26; // metres the light stands above the chosen plot

/** @param {boolean} still */
export function startPlots(still) {
  const section = el("plots", HTMLElement);
  const land = el("land", HTMLDivElement);
  const holder = el("map", HTMLDivElement);
  const rise = el("rise", HTMLVideoElement);
  const info = el("plot", HTMLDivElement);
  /** @type {"wide"|"tall"|""} */
  let shape = "";
  /** @type {SVGElement|null} */
  let light = null;

  /** @param {number} x @param {number} y @param {number} [z] @returns {[number, number]} */
  function at(x, y, z = 0) {
    const cam = SKY[shape || "wide"];
    const [u, v] = project(cam, [x, y, z]);
    return [u * cam.width, v * cam.height];
  }
  /** @param {string} id @param {number} [z] */
  function corners(id, z = 0) {
    const s = PLOTS.find((x) => x.id === id);
    if (!s) throw new Error(`No shape for ${id}`);
    return [at(s.x0, s.y0, z), at(s.x1, s.y0, z), at(s.x1, s.y1, z), at(s.x0, s.y1, z)];
  }
  /** @param {[number, number][]} points */
  const line = (points) => points.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");

  function draw() {
    const next = land.clientWidth / land.clientHeight < 0.8 ? "tall" : "wide";
    if (next === shape) return;
    shape = next;
    const { width, height } = SKY[shape];
    const map = svg("svg", {
      viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: "xMidYMid slice",
      role: "group",
      "aria-label": "24 plots, seen from the air",
    });
    const fade = svg("linearGradient", { id: "beam", x1: 0, y1: 1, x2: 0, y2: 0 });
    fade.append(
      svg("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.75 }),
      svg("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 }),
    );
    const defs = svg("defs", {});
    defs.append(fade);
    map.append(defs);
    plots.forEach((plot, i) => {
      const points = corners(plot.id);
      const [cx, cy] = [0, 1].map((k) => points.reduce((sum, c) => sum + c[k], 0) / 4);
      const number = plot.id.slice(1);
      const g = svg("g", {
        role: "button",
        tabindex: 0,
        "data-plot": plot.id,
        "aria-label": `Plot ${number}, ${plot.status}, faces ${plot.facing}`,
        "aria-pressed": String(choice.plot === plot.id),
        class: plot.status === "sold" ? "sold" : "",
        style: `--i:${i}`,
      });
      g.append(
        svg("polygon", { points: line(points), pathLength: 1 }),
        svg("text", { x: cx, y: cy, "text-anchor": "middle", "dominant-baseline": "central" }, number), // prettier-ignore
      );
      const pick = () => choose({ plot: choice.plot === plot.id ? null : plot.id });
      g.addEventListener("click", pick);
      g.addEventListener("keydown", (e) => {
        if (e instanceof KeyboardEvent && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          pick();
        }
      });
      map.append(g);
    });
    light = svg("g", { class: "beam" });
    map.append(light);
    holder.replaceChildren(map);
    show();
  }

  /** @param {number} by */
  function step(by) {
    const free = plots.filter((p) => p.status === "available");
    const i = free.findIndex((p) => p.id === choice.plot);
    choose({ plot: free[(i + by + free.length) % free.length].id });
  }

  function show() {
    for (const g of holder.querySelectorAll("[data-plot]"))
      g.setAttribute("aria-pressed", String(g.getAttribute("data-plot") === choice.plot));
    light?.replaceChildren();
    const plot = plots.find((p) => p.id === choice.plot);
    section.classList.toggle("picked", Boolean(plot));
    if (!plot) return info.replaceChildren();
    const [low, high] = [corners(plot.id), corners(plot.id, TALL)];
    light?.append(
      ...[0, 1, 2, 3].map((i) => {
        const j = (i + 1) % 4;
        return svg("polygon", { points: line([low[i], low[j], high[j], high[i]]), fill: "url(#beam)" }); // prettier-ignore
      }),
    );
    info.replaceChildren(
      make("div", { class: "plot-head" }, [
        make("h3", { text: `Plot ${plot.id.slice(1)}${plot.status === "sold" ? ", sold" : ""}` }),
        make("button", { type: "button", class: "down", "aria-label": "Plot before", onclick: () => step(-1) }), // prettier-ignore
        make("button", { type: "button", class: "up", "aria-label": "Next plot", onclick: () => step(1) }), // prettier-ignore
      ]),
      make("p", { class: "price", text: `₹${plot.priceLakh} lakh` }),
      facts([
        ["Size", `${plot.widthM} × ${plot.depthM} m, ${plot.areaSqft.toLocaleString("en-IN")} sq ft`], // prettier-ignore
        ["Faces", `${plot.facing}${plot.corner ? ", corner plot" : ""}`],
        ["Road", `${plot.roadM} metres wide`],
        ["Park", `about ${plot.parkM} metres away`],
      ]),
      make("p", { class: "note", text: "Sample price." }),
    );
  }

  /** The plots only fit the last picture, so a film that is late gives way to it. */
  function ready() {
    if (!rise.ended) {
      rise.pause();
      rise.classList.remove("on");
    }
    section.classList.add("ready");
  }
  function play() {
    draw();
    const line = /** @type {{connection?: {saveData?: boolean}}} */ (navigator).connection;
    if (still || line?.saveData || section.classList.contains("ready")) return ready();
    rise.addEventListener("ended", ready, { once: true });
    rise.addEventListener("error", ready, { once: true });
    rise.play().then(
      () => rise.classList.add("on"),
      () => ready(),
    );
    setTimeout(ready, 9000); // never keep the plots waiting for a slow line
  }
  // Fetched when the section is one screen away, played when it is on screen.
  const near = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting || still) return;
      near.disconnect();
      draw();
      rise.preload = "auto";
      rise.src = url(`film/rise-${shape}.mp4`);
    },
    { rootMargin: "100% 0px" },
  );
  near.observe(section);
  const seen = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      play();
    },
    { threshold: 0.45 },
  );
  seen.observe(section);
  holder.addEventListener("focusin", ready);
  new ResizeObserver(draw).observe(land);
  onChoice((c) => "plot" in c && show());
  draw();
}
