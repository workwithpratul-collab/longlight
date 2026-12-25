// The stage: the tower through the day, floors lifting open, and one floor
// from above. Pictures are drawn on a canvas; films play over it.
import { filterHomes, FLOORS } from "../domain/homes.js";
import { LIGHTS, SEASONS, sidesWith } from "../domain/light.js";
import { bestLight, clock, directSun, hours } from "../domain/sun.js";
import { cover, LANDING } from "../scene/camera.js";
import {
  around,
  ARRIVAL,
  DAY_TIMES,
  FLOOR_TIMES,
  loaded,
  picture,
  prepare,
  two,
} from "../scene/pictures.js";
import { band, fronts, overFloor, place, plate } from "../scene/tower.js";
import { choice, choose, chosenHome, homes, onChoice } from "../state.js";
import { el, fill, make, press, ramp, svg } from "./dom.js";
import { clear, play, reel, uncover } from "./film.js";
import { renderFloor, renderHome } from "./panel.js";

/** @typedef {"wide"|"tall"} Shape */
/** Which part of a picture stays in view when the screen crops it. @type {Record<Shape, {tower:[number,number], floor:[number,number]}>} */
const FOCUS = {
  wide: { tower: [0.58, 0.45], floor: [0.3, 0.5] },
  tall: { tower: [0.5, 0.45], floor: [0.5, 0.25] },
};
/** @param {[number, number]} f */
const css = ([x, y]) => `${x * 100}% ${y * 100}%`;

/** @param {boolean} still true when the visitor prefers no motion */
export function startStage(still) {
  const stage = el("stage", HTMLElement);
  const canvas = el("scene", HTMLCanvasElement);
  const marks = el("marks", SVGSVGElement);
  const labels = el("labels", HTMLDivElement);
  const rail = el("rail", HTMLDivElement);
  const ask = el("ask", HTMLDivElement);
  const panel = el("panel", HTMLDivElement);
  const found = el("found", HTMLParagraphElement);
  const slider = el("clock", HTMLInputElement);
  const time = el("time", HTMLOutputElement);
  const lights = el("lights", HTMLDivElement);
  const season = el("season", HTMLDivElement);
  const said = el("said", HTMLParagraphElement);
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d", { alpha: false }));

  /** @type {Shape} */
  let shape = "wide";
  /** The floor on screen, or null for the tower. @type {number|null} */
  let shown = null;
  let W = 0;
  let H = 0;
  let queued = false;
  let sweep = 0;
  /** Counts moves, so a newer one can overtake an older one. */
  let move = 0;
  /** @type {number|null} */
  let hover = null;

  const minutes = () => Number(slider.value);
  const date = () => SEASONS[choice.season].date;
  const view = () => stage.dataset.view;
  /** @param {string} name */
  const setView = (name) => void (stage.dataset.view = name);

  function request() {
    if (!queued) requestAnimationFrame(draw);
    queued = true;
  }

  /** @param {Shape} [s] */
  const focus = (s = shape) => css(FOCUS[s].tower);
  const camera = () => (shown === null ? LANDING[shape] : overFloor(shape, shown));
  const box = () => cover(camera(), W, H, FOCUS[shape][shown === null ? "tower" : "floor"]);

  /** @param {HTMLImageElement} image @param {number} alpha */
  function put(image, alpha) {
    if (!loaded(image) || alpha <= 0) return;
    const b = box();
    g.globalAlpha = Math.min(1, alpha);
    g.drawImage(image, b.x, b.y, b.w, b.h);
    g.globalAlpha = 1;
  }

  function draw() {
    queued = false;
    if (!W) return;
    const times = shown === null ? DAY_TIMES : FLOOR_TIMES;
    const { a, b, t } = around(times, minutes());
    /** @param {number} m */
    const path = (m) =>
      shown === null ? `day/${shape}/${m}.webp` : `open/${shape}/${two(shown)}-${m}.webp`;
    if (t < 0.999) {
      const first = picture(path(a), request);
      put(first, 1);
      if (t > 0.001) put(picture(path(b), request), loaded(first) ? t : 1);
    } else put(picture(path(b), request), 1);
    time.textContent = clock(5 * Math.round(minutes() / 5));
    slider.setAttribute("aria-valuetext", clock(minutes()));
    fill(slider);
    stage.dataset.sky = minutes() > 1040 ? "dark" : "light";
  }

  // --- what can be touched on the picture

  /** @param {[number, number][]} points */
  const outline = (points) => points.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");

  function drawMarks() {
    marks.setAttribute("viewBox", `0 0 ${W} ${H}`);
    marks.replaceChildren();
    labels.replaceChildren();
    const [cam, b] = [camera(), box()];
    if (view() === "tower") {
      const wanted = choice.light ? matching() : [];
      for (const h of wanted)
        for (const p of place(cam, b, fronts(h.id)))
          marks.append(svg("polygon", { points: outline(p), class: "lit" }));
      for (let floor = FLOORS; floor >= 1; floor--) {
        const group = svg("g", { class: "band", "data-floor": floor });
        for (const p of place(cam, b, band(floor)))
          group.append(svg("polygon", { points: outline(p) }));
        group.addEventListener("click", () => choose({ floor }));
        group.addEventListener("pointerenter", (e) => {
          if (e instanceof PointerEvent && e.pointerType === "mouse") aim(floor);
        });
        group.addEventListener("pointerleave", () => aim(null));
        marks.append(group);
      }
      aim(hover);
    } else if (view() === "floor" && shown !== null) {
      for (const h of homes.filter((x) => x.floor === shown)) {
        const [points] = place(cam, b, [plate(h.id)]);
        const free = h.status === "available";
        const mark = svg("polygon", {
          points: outline(points),
          class: `home ${free ? "" : "taken"} ${h.id === choice.home ? "chosen" : ""}`,
        });
        if (free) mark.addEventListener("click", () => choose({ home: h.id }));
        marks.append(mark);
        const x = points.reduce((s, p) => s + p[0], 0) / 4;
        const y = points.reduce((s, p) => s + p[1], 0) / 4;
        const label = make(
          "button",
          {
            type: "button",
            class: "tag",
            disabled: !free,
            "aria-pressed": String(h.id === choice.home),
            onclick: () => choose({ home: h.id }),
          },
          [
            make("strong", { text: h.id }),
            make("span", {
              text: free ? `${h.beds} bed` : h.status === "sold" ? "Sold" : "On hold",
            }),
          ],
        );
        label.style.left = `${x}px`;
        label.style.top = `${y}px`;
        labels.append(label);
      }
    }
  }

  /** Points out one floor, on the tower and on the rail. @param {number|null} floor */
  function aim(floor) {
    hover = floor;
    for (const n of marks.querySelectorAll(".band"))
      n.classList.toggle("on", Number(n.getAttribute("data-floor")) === floor);
    for (const b of rail.querySelectorAll("button"))
      b.classList.toggle("on", Number(b.value) === floor);
    if (floor !== null) void reel(`film/lift/${shape}/${two(floor)}.mp4`).catch(() => {});
  }

  rail.append(
    ...Array.from({ length: FLOORS }, (_, i) => FLOORS - i).map((floor) => {
      const free = homes.filter((h) => h.floor === floor && h.status === "available").length;
      return make(
        "button",
        {
          type: "button",
          value: String(floor),
          "aria-pressed": "false",
          onclick: () => choose({ floor }),
          onpointerenter: () => aim(floor),
          onpointerleave: () => aim(null),
          onfocus: () => aim(floor),
          onblur: () => aim(null),
        },
        [
          make("span", { class: "unseen", text: "Floor" }),
          " ",
          make("b", { text: String(floor) }),
          " ",
          make("span", { text: free ? `${free} free` : "Full" }),
        ],
      );
    }),
  );

  // --- moving

  /** Lets the sun travel to another hour. @param {number} to @param {number} [length] @returns {Promise<void>} */
  function sunTo(to, length = 900) {
    cancelAnimationFrame(sweep);
    const from = minutes();
    if (still || Math.abs(from - to) < 3) {
      slider.value = String(to);
      draw();
      return Promise.resolve();
    }
    const began = performance.now();
    return new Promise((done) => {
      /** @param {number} now */
      const step = (now) => {
        const t = ramp(now, began, began + length);
        slider.value = String(from + (to - from) * t);
        slider.dataset.at = String(from + (to - from) * t);
        draw();
        if (t < 1) sweep = requestAnimationFrame(step);
        else done();
      };
      sweep = requestAnimationFrame(step);
    });
  }

  /** @param {number[]} times */
  function limits(times) {
    slider.min = String(times[0]);
    slider.max = String(times[times.length - 1]);
  }

  /** Lifts everything above a floor away and looks down into it. @param {number} floor */
  async function openFloor(floor) {
    const mine = ++move;
    const first = `open/${shape}/${two(floor)}-${ARRIVAL}.webp`;
    if (shown !== null) {
      // Already above an open floor: step up or down to the other one.
      await prepare(`open/${shape}/${two(floor)}-${nearest(FLOOR_TIMES)}.webp`);
      if (mine !== move) return;
      shown = floor;
      return settle("floor");
    }
    setView("moving");
    aimOnly(floor);
    const film = `film/lift/${shape}/${two(floor)}.mp4`;
    if (!still) void reel(film).catch(() => {});
    const pictures = prepare(first);
    await sunTo(ARRIVAL, 650);
    if (mine !== move) return;
    if (!still)
      await play(film, {
        focus: css(FOCUS[shape].tower),
        until: css(FOCUS[shape].floor),
        started: () => marks.replaceChildren(),
      });
    await pictures;
    if (mine !== move) return;
    shown = floor;
    limits(FLOOR_TIMES);
    slider.value = String(ARRIVAL);
    settle("floor");
    for (const t of FLOOR_TIMES) picture(`open/${shape}/${two(floor)}-${t}.webp`);
    showBest();
  }

  /** Brings the chosen home's best light in, once its floor is open. */
  function showBest() {
    const home = chosenHome();
    const best = home && bestLight(date(), home.facing);
    if (!best) return;
    const at = FLOOR_TIMES.reduce((a, b) => (Math.abs(b - best) < Math.abs(a - best) ? b : a));
    void Promise.all(
      FLOOR_TIMES.map((t) => prepare(`open/${shape}/${two(home.floor)}-${t}.webp`)),
    ).then(() => {
      if (view() === "floor" && choice.home === home.id) void sunTo(at, 1600);
    });
  }

  /** Keeps one floor marked while the film is fetched. @param {number} floor */
  function aimOnly(floor) {
    for (const n of marks.querySelectorAll(".band"))
      n.classList.toggle("on", Number(n.getAttribute("data-floor")) === floor);
    for (const n of marks.querySelectorAll(".lit")) n.remove();
  }

  async function closeFloor() {
    const mine = ++move;
    const from = shown;
    if (from === null) return settle("tower");
    setView("moving");
    marks.replaceChildren();
    labels.replaceChildren();
    void prepare(`day/${shape}/${ARRIVAL}.webp`);
    await sunTo(ARRIVAL, 500);
    if (mine !== move) return;
    const back = still
      ? Promise.resolve(false)
      : play(`film/lift/${shape}/${two(from)}-back.mp4`, {
          focus: css(FOCUS[shape].floor),
          until: css(FOCUS[shape].tower),
        });
    await back;
    await prepare(`day/${shape}/${ARRIVAL}.webp`);
    if (mine !== move) return;
    shown = null;
    limits(DAY_TIMES);
    slider.value = String(ARRIVAL);
    settle("tower");
  }

  /** @param {number[]} times */
  const nearest = (times) =>
    times.reduce((a, b) => (Math.abs(b - minutes()) < Math.abs(a - minutes()) ? b : a));

  /** Everything that belongs to a resting view. @param {"tower"|"floor"} name */
  function settle(name) {
    setView(name);
    draw();
    uncover();
    drawMarks();
    press(rail, shown === null ? null : String(shown));
    said.textContent = shown === null ? "The whole tower." : `Floor ${shown} is open.`;
    details();
  }

  function details() {
    const home = chosenHome();
    ask.hidden = view() !== "tower";
    panel.hidden = !(view() === "floor" || (view() === "inside" && panel.dataset.asked === "yes"));
    if (view() === "floor" || view() === "inside") {
      if (home) renderHome(panel, home);
      else if (shown !== null) renderFloor(panel, shown);
    }
  }

  // --- choosing by light

  const matching = () => {
    const sides = choice.light ? sidesWith(date(), choice.light) : [];
    return filterHomes(homes, { availableOnly: true }).filter(
      (h) => !choice.light || sides.includes(h.facing),
    );
  };

  function describe() {
    found.replaceChildren();
    const light = LIGHTS.find((l) => l.id === choice.light);
    if (!light) {
      found.textContent = "Or tap any floor to lift the tower open.";
      return;
    }
    const list = matching();
    const month = SEASONS[choice.season].label;
    if (!list.length) {
      found.textContent = `In ${month}, no side of the tower gets that. Try another month.`;
      return;
    }
    const sides = [...new Set(list.map((h) => h.facing))];
    const sun = directSun(date(), sides[0]);
    const when =
      light.id === "shade"
        ? "Little or no direct sun"
        : sides.length === 1 && sun
          ? `Sun ${hours(sun.spans)}`
          : "Sun at those hours";
    // Offer the show home when it matches, since that one can be walked through.
    const best = list.find((h) => h.id === "701" || h.id === "703") ?? list[list.length - 1];
    const hidden = sides.length === 1 && sides[0] === "east" ? " They're on the far side." : "";
    found.append(
      `${list.length} homes, facing ${sides.join(" or ")}. ${when} in ${month}.${hidden}${choice.season === "winter" ? "" : " The pictures show December."} `,
      make("button", {
        type: "button",
        class: "go",
        text: `Open home ${best.id}`,
        onclick: () => choose({ home: best.id }),
      }),
    );
  }

  lights.append(
    ...LIGHTS.map((l) =>
      make("button", {
        type: "button",
        value: l.id,
        "aria-pressed": "false",
        text: l.label,
        onclick: () => choose({ light: choice.light === l.id ? null : l.id }),
      }),
    ),
  );
  season.append(
    ...Object.entries(SEASONS).map(([id, s]) =>
      make("button", {
        type: "button",
        value: id,
        "aria-pressed": String(id === choice.season),
        text: s.label,
        onclick: () => choose({ season: /** @type {import("../domain/light.js").Season} */ (id) }),
      }),
    ),
  );

  /** The hour to show for the chosen light. */
  function hourFor() {
    const [side] = choice.light && choice.light !== "shade" ? sidesWith(date(), choice.light) : [];
    if (!side) return null;
    return choice.light === "day" ? 720 : bestLight(date(), side);
  }

  onChoice(async (changed) => {
    if ("light" in changed) press(lights, choice.light);
    if ("season" in changed) press(season, choice.season);
    if ("light" in changed || "season" in changed) describe();
    if ("inside" in changed || choice.inside) return details();
    if ("floor" in changed) {
      if (choice.floor === null) return closeFloor();
      return openFloor(choice.floor);
    }
    if (view() === "tower" && ("light" in changed || "season" in changed)) {
      drawMarks();
      const hour = hourFor();
      if (hour !== null) return sunTo(hour);
    }
    if (view() === "floor") {
      drawMarks();
      details();
      if (changed.home) showBest();
    }
  });

  slider.addEventListener("input", () => {
    cancelAnimationFrame(sweep);
    draw();
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || choice.inside) return;
    if (choice.home) choose({ home: null });
    else if (choice.floor !== null) choose({ floor: null });
  });

  function measure() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    const ratio = Math.min(devicePixelRatio, 2, 2560 / W);
    const [w, h] = [Math.round(W * ratio), Math.round(H * ratio)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    g.setTransform(w / W, 0, 0, h / H, 0, 0);
    g.imageSmoothingQuality = "high";
    shape = W / H < 0.8 ? "tall" : "wide";
    draw();
    if (view() === "tower" || view() === "floor") drawMarks();
  }
  new ResizeObserver(measure).observe(canvas);
  limits(DAY_TIMES);
  slider.value = String(ARRIVAL);
  slider.step = "any";
  describe();
  measure();

  return {
    shape: () => shape,
    focus,
    /** Where an opened floor sits in the frame, for films that start there. */
    floorFocus: () => css(FOCUS[shape].floor),
    /** The opening is over: the tower is the visitor's. */
    arrive() {
      const sent = homes.find((h) => location.hash === `#home-${h.id}`);
      if (choice.floor === null) settle("tower");
      if (sent) choose({ home: sent.id });
      // The rest of the day loads quietly, so the slider answers at once.
      for (const t of DAY_TIMES) picture(`day/${shape}/${t}.webp`, request);
    },
    /** Takes the visitor off the stage's own views while they walk inside. */
    step: setView,
    /** @param {number} floor @param {number} at */
    async over(floor, at) {
      move++;
      await prepare(`open/${shape}/${two(floor)}-${at}.webp`);
      if (shown !== floor) {
        shown = floor;
        limits(FLOOR_TIMES);
        draw();
      }
      marks.replaceChildren();
      labels.replaceChildren();
      await sunTo(at, 700);
    },
    rest: () => settle("floor"),
    details,
    stop: clear,
  };
}
