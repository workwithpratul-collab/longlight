// The stage: the building, a floor lifted open, and the light on both.
// Pictures are drawn on a canvas; films play over it.
import { filterHomes, FLOORS } from "../domain/homes.js";
import { LIGHTS, SEASONS, sidesWith } from "../domain/light.js";
import { bestLight, directSun, hours } from "../domain/sun.js";
import { cover, LANDING, overFloor } from "../scene/camera.js";
import { around, ARRIVAL, FLOOR_TIMES, loaded, picture, prepare, two } from "../scene/pictures.js";
import { place, plate, TURN_TO } from "../scene/tower.js";
import { choice, choose, chosenHome, homes, onChoice } from "../state.js";
import { createBuilding } from "./building.js";
import { el, make, press, ramp, svg } from "./dom.js";
import { clear, play, reel, uncover } from "./film.js";
import { gsap, hold, travel } from "./motion.js";
import { renderFloorbar, renderHome } from "./panel.js";

/** @typedef {"wide"|"tall"} Shape */
/** Which part of a picture stays in view when the screen crops it. @type {Record<Shape, {tower:[number,number], floor:[number,number]}>} */
const FOCUS = {
  wide: { tower: [0.58, 0.45], floor: [0.3, 0.5] },
  tall: { tower: [0.5, 0.45], floor: [0.5, 0.25] },
};
/** The hours each kind of light is shown at: on the building, and over an open floor. @type {Record<string, [number, number]>} */
const SHOWN = {
  morning: [440, 440],
  day: [720, 630],
  evening: [1005, 1005],
  shade: [720, 630],
  night: [1095, 1095],
};
/** @param {[number, number]} f */
const css = ([x, y]) => `${x * 100}% ${y * 100}%`;

/** @param {boolean} still true when the visitor prefers no motion */
export function startStage(still) {
  const stage = el("stage", HTMLElement);
  const canvas = el("scene", HTMLCanvasElement);
  const video = el("film", HTMLVideoElement);
  const marks = el("marks", SVGSVGElement);
  const labels = el("labels", HTMLDivElement);
  const panel = el("panel", HTMLDivElement);
  const floorbar = el("floorbar", HTMLDivElement);
  const found = el("found", HTMLParagraphElement);
  const lightNow = el("light-now", HTMLButtonElement);
  const lightName = el("light-name", HTMLSpanElement);
  const lightMenu = el("light-menu", HTMLDivElement);
  const lights = el("lights", HTMLDivElement);
  const season = el("season", HTMLDivElement);
  const said = el("said", HTMLParagraphElement);
  const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d", { alpha: false }));

  /** @type {Shape} */
  let shape = "wide";
  /** The floor on screen, or null for the building. @type {number|null} */
  let shown = null;
  let W = 0;
  let H = 0;
  let queued = false;
  /** Counts moves, so a newer one can overtake an older one. */
  let move = 0;
  /** The hour over an open floor. */
  const hour = { at: ARRIVAL };
  let mood = "";

  const date = () => SEASONS[choice.season].date;
  const view = () => stage.dataset.view;
  /** @param {string} name */
  const setView = (name) => void (stage.dataset.view = name);

  const building = createBuilding({
    canvas,
    g,
    size: () => ({ W, H, shape }),
    active: () => view() === "tower" || (view() === "moving" && shown === null),
    open: (floor) => choose({ floor }),
    still,
  });

  const request = () => {
    if (!queued) requestAnimationFrame(draw);
    queued = true;
  };
  const floorBox = () => cover(overFloor(shape, shown ?? 1), W, H, FOCUS[shape].floor);

  /** Going up or down one floor: the floor being left, and how far along it is. */
  const lift = { from: 0, at: ARRIVAL, by: 1, t: 1 };

  /** @param {HTMLImageElement} image @param {number} alpha @param {number} [down] moved this far, as a share of the screen */
  function put(image, alpha, down = 0) {
    if (!loaded(image) || alpha <= 0) return;
    const b = floorBox();
    // A little larger while it moves, so its edge never shows.
    const more = 2 * Math.abs(down);
    b.x -= (b.w * more) / 2;
    b.y += down * H - (b.h * more) / 2;
    b.w *= 1 + more;
    b.h *= 1 + more;
    g.globalAlpha = Math.min(1, alpha);
    g.drawImage(image, b.x, b.y, b.w, b.h);
    g.globalAlpha = 1;
  }
  /** @param {number} floor @param {number} at */
  const open = (floor, at) => `open/${shape}/${two(floor)}-${at}.webp`;

  function draw() {
    queued = false;
    if (!W) return;
    if (shown === null) return building.draw();
    if (lift.t < 1) {
      // Like a lift: one floor sinks or rises out of view as the next arrives.
      put(picture(open(lift.from, lift.at)), 1, lift.by * lift.t * 0.06);
      return put(
        picture(open(shown, lift.at)),
        ramp(lift.t, 0.1, 0.8),
        -lift.by * (1 - lift.t) * 0.06,
      );
    }
    const { a, b, t } = around(FLOOR_TIMES, hour.at);
    if (t > 0.999) return put(picture(open(shown, b), request), 1);
    const first = picture(open(shown, a), request);
    put(first, 1);
    if (t > 0.001) put(picture(open(shown, b), request), loaded(first) ? t : 1);
  }

  /** Dark pictures get pale words, and the other way round. */
  function tone() {
    const at = shown === null ? building.time() : hour.at;
    document.body.classList.toggle("dark-sky", at > 1040);
    // An open floor is seen against the garden, which is dark at any hour.
    stage.dataset.sky = at > 1040 || shown !== null ? "dark" : "light";
  }

  /** The header changes colour while a film is under it. @param {"light"|"dark"} to @param {number} after seconds */
  function sky(to, after) {
    const mine = move;
    gsap.delayedCall(after, () => mine === move && (stage.dataset.sky = to));
  }

  // --- what can be touched over an open floor

  /** @param {[number, number][]} points */
  const outline = (points) => points.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");

  function drawMarks() {
    marks.setAttribute("viewBox", `0 0 ${W} ${H}`);
    marks.replaceChildren();
    if (view() !== "floor" || shown === null) return void (view() === "inside" || labels.replaceChildren()); // prettier-ignore
    labels.replaceChildren();
    const [cam, b] = [overFloor(shape, shown), floorBox()];
    for (const h of homes.filter((x) => x.floor === shown)) {
      const [points] = place(cam, b, [plate(h.id)]);
      const free = h.status === "available";
      const on = h.id === choice.home;
      const mark = svg("polygon", {
        points: outline(points),
        class: `home ${free ? "" : "taken"} ${on ? "chosen" : ""}`,
      });
      if (free) mark.addEventListener("click", () => choose({ home: h.id }));
      marks.append(mark);
      const [x, y] = [0, 1].map((k) => points.reduce((s, p) => s + p[k], 0) / 4);
      const label = make(
        "button",
        {
          type: "button",
          class: "tag",
          disabled: !free,
          "aria-pressed": String(on),
          onclick: () => choose({ home: on ? null : h.id }),
          onpointerenter: () => mark.classList.add("near"),
          onpointerleave: () => mark.classList.remove("near"),
        },
        [
          make("strong", { text: h.id }),
          make("span", {}, [
            ...(free ? [make("span", { class: "beds", text: `${h.beds} bed, ` })] : []),
            free ? `₹${h.priceLakh} lakh` : h.status === "sold" ? "Sold" : "On hold",
          ]),
        ],
      );
      label.style.left = `${Math.max(56, Math.min(W - 56, x))}px`;
      label.style.top = `${y}px`;
      labels.append(label);
    }
  }

  // --- moving

  /** Lets the sun travel over an open floor. @param {number} to @param {number} [seconds] @returns {Promise<void>} */
  function sunTo(to, seconds = 1.2) {
    gsap.killTweensOf(hour);
    if (still || Math.abs(hour.at - to) < 3) {
      hour.at = to;
      draw();
      tone();
      return Promise.resolve();
    }
    return new Promise((done) => {
      gsap.to(hour, {
        at: to,
        duration: seconds,
        ease: "sine.inOut",
        onUpdate: draw,
        onInterrupt: () => done(),
        onComplete: () => {
          tone();
          done();
        },
      });
    });
  }

  /**
   * The first screen shows the landing view closer than the films do. This is
   * how far a film must grow to sit exactly on it.
   */
  function close() {
    const a = cover(LANDING[shape], W, H, FOCUS[shape].tower);
    const hero = building.box();
    const [k, cx, cy] = shape === "wide" ? [1.3, 0.56, 0.46] : [1.7, 0.58, 0.46];
    const b = { w: hero.w * k, h: hero.h * k, x: 0, y: 0 };
    b.x = hero.x + hero.w / 2 - cx * b.w;
    b.y = hero.y + hero.h / 2 - cy * b.h;
    const s = b.w / a.w;
    return { x: b.x - a.x * s, y: b.y - a.y * s, scale: s, transformOrigin: "0 0" };
  }
  const flat = { x: 0, y: 0, scale: 1, transformOrigin: "0 0" };

  /** Lifts everything above a floor away and looks down into it. @param {number} floor */
  async function openFloor(floor) {
    const mine = ++move;
    showMenu(false);
    if (shown !== null) {
      // Already above an open floor: step up or down to the other one.
      const at = FLOOR_TIMES.reduce((a, b) => (Math.abs(b - hour.at) < Math.abs(a - hour.at) ? b : a)); // prettier-ignore
      await prepare(open(floor, at));
      if (mine !== move) return;
      gsap.killTweensOf(hour);
      gsap.killTweensOf(lift);
      Object.assign(lift, { from: shown, at, by: Math.sign(floor - shown) || 1, t: still ? 1 : 0 });
      hour.at = at;
      shown = floor;
      if (!still) {
        marks.replaceChildren();
        labels.replaceChildren();
        renderFloorbar(floorbar, floor);
        await new Promise((done) => {
          gsap.to(lift, { t: 1, duration: 0.6, ease: "power2.inOut", onUpdate: draw, onComplete: done, onInterrupt: done }); // prettier-ignore
        });
        if (mine !== move) return;
        lift.t = 1;
      }
      settle("floor");
      return follow();
    }
    building.rest();
    building.show([]);
    setView("moving");
    const film = `film/lift/${shape}/${two(floor)}.mp4`;
    if (!still) void reel(film).catch(() => {});
    const pictures = prepare(open(floor, ARRIVAL));
    await Promise.all([building.turnTo(0), building.light(ARRIVAL, 0.7)]);
    if (mine !== move) return;
    tone();
    if (!still)
      await play(film, {
        focus: css(FOCUS[shape].tower),
        until: css(FOCUS[shape].floor),
        ready: () => gsap.set(video, close()),
        started: () => {
          gsap.to(video, { ...flat, duration: 1.3, ease: "power2.inOut" });
          sky("dark", 1.7);
        },
      });
    await pictures;
    if (mine !== move) return;
    shown = floor;
    hour.at = ARRIVAL;
    settle("floor");
    for (const t of FLOOR_TIMES) picture(open(floor, t));
    follow();
  }

  /** Brings in the chosen light, or the chosen home's best one. */
  function follow() {
    const home = chosenHome();
    const best = home && bestLight(date(), home.facing);
    const wanted = mood ? SHOWN[mood][1] : best;
    if (!wanted || shown === null) return;
    const at = FLOOR_TIMES.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a));
    const floor = shown;
    void Promise.all(FLOOR_TIMES.map((t) => prepare(open(floor, t)))).then(() => {
      if (view() === "floor" && shown === floor) void sunTo(at, 1.6);
    });
  }

  async function closeFloor() {
    const mine = ++move;
    const from = shown;
    showMenu(false);
    if (from === null) return settle("tower");
    setView("moving");
    panel.hidden = floorbar.hidden = true;
    marks.replaceChildren();
    labels.replaceChildren();
    void prepare(`turn/${shape}/${ARRIVAL}/0.webp`);
    await sunTo(ARRIVAL, 0.5);
    if (mine !== move) return;
    if (!still) {
      gsap.set(video, flat);
      await play(`film/lift/${shape}/${two(from)}-back.mp4`, {
        focus: css(FOCUS[shape].floor),
        until: css(FOCUS[shape].tower),
        ready: () => gsap.set(video, flat),
        started: () => {
          gsap.to(video, { ...close(), duration: 1.4, delay: Math.max(0, video.duration - 1.45), ease: "power2.inOut" }); // prettier-ignore
          sky("light", 0.9);
        },
      });
    }
    await prepare(`turn/${shape}/${ARRIVAL}/0.webp`);
    if (mine !== move) return;
    shown = null;
    settle("tower");
    if (mood) void showMood();
    else building.teach();
  }

  /** Everything that belongs to a resting view. @param {"tower"|"floor"} name */
  function settle(name) {
    setView(name);
    draw();
    uncover();
    drawMarks();
    tone();
    said.textContent = shown === null ? "The whole building." : `Floor ${shown} is open.`;
    describe();
    details();
  }

  function details() {
    const home = chosenHome();
    const over = view() === "floor";
    const asked = view() === "inside" && panel.dataset.asked === "yes";
    floorbar.hidden = !over;
    if (over && shown !== null) renderFloorbar(floorbar, shown);
    const show = home !== null && (over || asked);
    if (show && home) {
      renderHome(panel, home);
      if (panel.hidden && !still)
        gsap.fromTo(panel, { [shape === "tall" || W < 820 ? "yPercent" : "xPercent"]: 104 }, { xPercent: 0, yPercent: 0, duration: 0.6 }); // prettier-ignore
    }
    panel.hidden = !show;
    stage.classList.toggle("with-panel", show);
  }

  // --- choosing by light

  const matching = (/** @type {string|null} */ light = choice.light) => {
    const sides = light ? sidesWith(date(), /** @type {import("../domain/light.js").Light} */ (light)) : []; // prettier-ignore
    return filterHomes(homes, { availableOnly: true }).filter((h) => sides.includes(h.facing));
  };

  const options = [...LIGHTS, { id: "night", label: "After dark" }];
  function renderLights() {
    const clear = make("button", {
      type: "button",
      class: "clear",
      text: "Clear this choice",
      onclick: () => pick(""),
    });
    lights.replaceChildren(
      ...options.map((l) => {
        const list = l.id === "night" ? [] : matching(l.id);
        const sides = [...new Set(list.map((h) => h.facing))];
        return make(
          "button",
          {
            type: "button",
            value: l.id,
            "aria-pressed": String(mood === l.id),
            onclick: () => pick(mood === l.id ? "" : l.id),
          },
          [
            make("span", { class: "disc", "data-mood": l.id, "aria-hidden": "true" }),
            make("b", { text: l.label }),
            make("small", {
              text: l.id === "night" ? "Windows lit" : list.length ? `${list.length} homes, ${sides.join(" and ")}` : "None this month", // prettier-ignore
            }),
          ],
        );
      }),
      ...(mood ? [clear] : []),
    );
  }
  /** @param {string} id */
  function pick(id) {
    mood = id;
    showMenu(false);
    lightNow.focus({ preventScroll: true });
    const light = /** @type {import("../domain/light.js").Light|null} */ (id && id !== "night" ? id : null); // prettier-ignore
    if (light === choice.light) relight();
    else choose({ light });
  }
  function relight() {
    press(lights, mood || null);
    lightName.textContent = options.find((l) => l.id === mood)?.label ?? "Choose your light";
    lightNow.dataset.mood = mood;
    describe();
    if (view() === "tower") return void showMood();
    if (view() === "floor") follow();
  }

  /** Turns the building to the side with that light and marks its homes. */
  async function showMood() {
    const mine = ++move;
    building.rest();
    const list = matching();
    building.show([]);
    const side = list[0]?.facing;
    // The evening picture comes from the sun's own side when more than one matches.
    const to = mood && side ? TURN_TO[side] : mood === "night" ? building.degrees() : 0;
    const time = mood ? SHOWN[mood][0] : ARRIVAL;
    await building.turnTo(to);
    if (mine !== move) return;
    await building.light(time);
    if (mine !== move) return;
    tone();
    building.show(list, choice.light === "shade");
  }

  function describe() {
    found.replaceChildren();
    const light = LIGHTS.find((l) => l.id === choice.light);
    if (!light || view() === "floor") return;
    const list = matching();
    const month = SEASONS[choice.season].label;
    if (!list.length) {
      found.textContent = `In ${month}, no side of the building gets that. Try another month.`;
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
    found.append(
      make("span", {
        text: `${list.length} homes face ${sides.join(" or ")}. ${when} in ${month}.${choice.season === "winter" ? "" : " The pictures show December."}`,
      }),
      make("button", {
        type: "button",
        class: "go",
        text: `Open home ${best.id}`,
        onclick: () => choose({ home: best.id }),
      }),
    );
  }

  /** @param {boolean} open */
  function showMenu(open) {
    if (lightMenu.hidden === !open) return;
    lightNow.setAttribute("aria-expanded", String(open));
    if (open) {
      renderLights();
      building.hideHint();
      lightMenu.hidden = false;
      stage.classList.add("choosing");
      if (!still) {
        gsap.fromTo(lightMenu, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.35 });
        gsap.fromTo(lights.children, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.04, clearProps: "all" }); // prettier-ignore
      }
    } else {
      lightMenu.hidden = true;
      stage.classList.remove("choosing");
    }
  }
  lightNow.addEventListener("click", () => showMenu(Boolean(lightMenu.hidden)));
  document.addEventListener("pointerdown", (e) => {
    if (e.target instanceof Node && !el("light", HTMLDivElement).contains(e.target)) showMenu(false); // prettier-ignore
  });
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

  onChoice(async (changed) => {
    if ("season" in changed) {
      press(season, choice.season);
      renderLights();
    }
    if ("light" in changed || "season" in changed) relight();
    if ("inside" in changed || choice.inside) return details();
    if ("floor" in changed) {
      if (choice.floor === null) return closeFloor();
      return openFloor(choice.floor);
    }
    if (view() === "floor") {
      drawMarks();
      details();
      if (changed.home) follow();
    }
  });

  addEventListener("keydown", (e) => {
    const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    const typing =
      e.target instanceof Element && e.target.closest("select, input, summary, .light");
    if (by && view() === "floor" && choice.floor !== null && !choice.home && !typing) {
      const floor = choice.floor + by;
      if (floor < 1 || floor > FLOORS || scrollY > innerHeight * 0.4) return;
      e.preventDefault();
      return choose({ floor });
    }
    if (e.key !== "Escape" || choice.inside) return;
    if (!lightMenu.hidden) {
      showMenu(false);
      lightNow.focus();
    } else if (choice.home) choose({ home: null });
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
    const was = shape;
    shape = W / H < 0.8 ? "tall" : "wide";
    if (was !== shape) building.reshape();
    draw();
    drawMarks();
  }
  new ResizeObserver(measure).observe(canvas);
  measure();

  /** Back to the whole building, from wherever someone is. */
  async function home() {
    travel(stage);
    mood = "";
    if (choice.light) choose({ light: null });
    else relight();
    if (choice.inside || choice.floor !== null) choose({ floor: null, home: null, inside: null });
  }

  return {
    shape: () => shape,
    focus: () => css(FOCUS[shape].tower),
    /** Where an opened floor sits in the frame, for films that start there. */
    floorFocus: () => css(FOCUS[shape].floor),
    close,
    flat,
    home,
    /** The opening is over: the building is the visitor's. */
    arrive() {
      const sent = homes.find((h) => location.hash === `#home-${h.id}`);
      if (choice.floor === null) settle("tower");
      hold(false);
      building.warm();
      if (sent) choose({ home: sent.id });
      else if (choice.floor === null) building.teach();
    },
    /** Takes the visitor off the stage's own views while they walk inside. */
    step: setView,
    /** @param {number} floor @param {number} at */
    async over(floor, at) {
      move++;
      gsap.set(video, flat);
      await prepare(open(floor, at));
      if (shown !== floor) {
        shown = floor;
        draw();
      }
      marks.replaceChildren();
      labels.replaceChildren();
      await sunTo(at, 0.7);
    },
    /** From a room straight back to the whole building. */
    async out() {
      hour.at = ARRIVAL;
      return closeFloor();
    },
    rest: () => settle("floor"),
    details,
    stop: clear,
    ramp,
    floors: FLOORS,
  };
}
