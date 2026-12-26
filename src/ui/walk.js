// Walking through a show home: the way in, looking around, moving between
// rooms, and a small plan that says where you are.
import { LAYOUTS } from "../domain/layouts.js";
import { ENTRY, HOUR_NAMES, toWorld, tourFor, TOURS } from "../domain/tour.js";
import { floorLevel, INSIDE_LENS } from "../scene/camera.js";
import { createPanorama } from "../scene/panorama.js";
import { picture } from "../scene/pictures.js";
import { choice, choose, homes, onChoice } from "../state.js";
import { el, make, press, ramp, svg } from "./dom.js";
import { play, reel, uncover } from "./film.js";

/** @typedef {import("../domain/tour.js").Room} Place */
const EYE = 1.52;

/** @param {NonNullable<ReturnType<typeof import("./stage.js").startStage>>} stage @param {boolean} still */
export function startWalk(stage, still) {
  const canvas = el("tour", HTMLCanvasElement);
  const walk = el("walk", HTMLDivElement);
  const roomTabs = el("rooms", HTMLDivElement);
  const times = el("light-times", HTMLDivElement);
  const plan = el("plan", HTMLDivElement);
  const labels = el("labels", HTMLDivElement);
  const panel = el("panel", HTMLDivElement);
  const said = el("said", HTMLParagraphElement);
  /** @type {ReturnType<typeof createPanorama>|undefined} */
  let view;
  let tour = TOURS[0];
  /** @type {Place} */
  let place = tour.rooms[0];
  let hour = 0;
  /** @type {Map<string, Promise<import("../scene/panorama.js").Room>>} */
  const rooms = new Map();
  /** @type {import("../scene/panorama.js").Room|null} */
  let here = null;
  /** @type {{room:import("../scene/panorama.js").Room, t:number}|null} */
  let going = null;
  /** @type {[number,number,number]} */
  let eye = [0, 0, 0];
  const look = { yaw: 0, pitch: -5, wide: 1 };
  const drift = { yaw: 0, pitch: 0 };
  let ticking = 0;
  let visit = 0;
  /** @type {SVGElement|null} */
  let cone = null;

  /** @param {Place} p @returns {[number,number,number]} */
  const standing = (p) => [...toWorld(tour, p.at), floorLevel(7) + EYE];
  /** The compass bearing a room is first seen at. @param {Place} p */
  const bearing = (p) => {
    const [a, b] = [toWorld(tour, p.at), toWorld(tour, p.look)];
    return ((Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI + 360) % 360;
  };
  /** How the picture fills the screen; starts exactly as the film inside ends. @returns {[number,number]} */
  function zoom() {
    const [W, H] = [canvas.clientWidth || 1, canvas.clientHeight || 1];
    const wide = stage.shape() === "wide";
    const cover = wide ? Math.max(W / 1600, H / 900) : Math.max(W / 900, H / 1600);
    const focal = ((wide ? INSIDE_LENS.wide : INSIDE_LENS.tall) / 36) * 1600 * cover * look.wide;
    return [(2 * focal) / W, (2 * focal) / H];
  }

  /** @param {Place} p @param {number} at */
  function load(p, at) {
    const key = `${tour.home}/${p.id}-${at}`;
    let room = rooms.get(key);
    if (!room) {
      const spot = standing(p);
      const base = `pano/${key}`;
      /** @param {string} file */
      const get = async (file) => {
        const image = picture(`${base}/${file}`);
        await image.decode();
        return image;
      };
      room = Promise.all([get("distance.png"), ...[0, 1, 2, 3, 4, 5].map((i) => get(`${i}.webp`))]).then(
        ([distance, ...sides]) => {
          if (!view) throw new Error("no 3D here");
          return view.room(spot, sides, distance);
        },
      ); // prettier-ignore
      room.catch(() => rooms.delete(key));
      rooms.set(key, room);
    }
    return room;
  }

  function draw() {
    if (!view || !here) return;
    const lens = { ...look, zoom: zoom() };
    view.draw(
      going
        ? [
            { room: going.room, alpha: 1 },
            { room: here, alpha: 1 - ramp(going.t, 0.25, 0.9) },
          ]
        : [{ room: here, alpha: 1 }],
      eye,
      lens,
    );
    for (const tag of labels.querySelectorAll("button")) {
      const target = tour.rooms.find((r) => r.id === tag.value);
      const [x, y, z] = target ? standing(target) : eye;
      const at = going || !target ? null : view.find([x, y, z - 0.95], eye, lens);
      tag.hidden = !at || at[0] < 0.03 || at[0] > 0.97 || at[1] < 0.1 || at[1] > 0.86;
      if (at) {
        tag.style.left = `${at[0] * 100}%`;
        tag.style.top = `${at[1] * 100}%`;
      }
    }
    cone?.setAttribute("transform", `translate(${eye[0]} ${-eye[1]}) rotate(${look.yaw})`);
  }

  /** Keeps turning for a moment after the finger lifts. */
  function tick() {
    ticking = 0;
    look.yaw += drift.yaw;
    look.pitch = Math.max(-75, Math.min(75, look.pitch + drift.pitch));
    drift.yaw *= 0.92;
    drift.pitch *= 0.92;
    draw();
    if (Math.abs(drift.yaw) + Math.abs(drift.pitch) > 0.02) again();
  }
  const again = () => void (ticking ||= requestAnimationFrame(tick));

  /** @param {Place} next @param {number} at */
  async function goTo(next, at) {
    const mine = ++visit;
    walk.classList.add("busy");
    const room = await load(next, at).catch(() => null);
    walk.classList.remove("busy");
    if (mine !== visit) return;
    if (!room) return void (said.textContent = "That room didn't load. Try it again.");
    const from = eye;
    const to = standing(next);
    const moved = next !== place;
    const turn = moved ? ((bearing(next) - look.yaw + 540) % 360) - 180 : 0;
    const start = look.yaw;
    going = { room, t: 0 };
    if (!still) {
      const began = performance.now();
      const length = moved ? 1300 : 700;
      await new Promise((done) => {
        /** @param {number} now */
        const step = (now) => {
          if (mine !== visit || !going) return done(null);
          const t = Math.min(1, (now - began) / length);
          const e = ramp(t, 0, 1);
          going.t = t;
          eye = /** @type {[number,number,number]} */ (from.map((v, i) => v + (to[i] - v) * e));
          look.yaw = start + turn * ramp(t, 0.15, 1);
          draw();
          if (t < 1) requestAnimationFrame(step);
          else done(null);
        };
        requestAnimationFrame(step);
      });
      if (mine !== visit) return;
    }
    [here, going, eye, place, hour] = [room, null, to, next, at];
    look.yaw = start + turn;
    settle();
  }

  /** Buttons and plan for the room you are in. */
  function settle() {
    press(roomTabs, place.id);
    const current = roomTabs.querySelector('[aria-pressed="true"]');
    if (current instanceof HTMLElement)
      roomTabs.scrollTo({ left: current.offsetLeft - 60, behavior: still ? "auto" : "smooth" });
    times.replaceChildren(
      ...(place.hours.length > 1 ? place.hours : []).map((h) =>
        make("button", {
          type: "button",
          value: String(h),
          "aria-pressed": String(h === hour),
          text: HOUR_NAMES[h],
          onclick: () => void goTo(place, h),
        }),
      ),
    );
    labels.replaceChildren(
      ...place.to.map((id) => {
        const target = /** @type {Place} */ (tour.rooms.find((r) => r.id === id));
        return make(
          "button",
          {
            type: "button",
            class: "spot",
            value: id,
            onclick: () => void goTo(target, target.hours[0]),
          },
          [make("span", { text: target.name })],
        );
      }),
    );
    for (const dot of plan.querySelectorAll("[data-room]"))
      dot.classList.toggle("on", dot.getAttribute("data-room") === place.id);
    said.textContent = `${place.name}, home ${tour.home}.`;
    draw();
    for (const id of place.to) {
      const next = tour.rooms.find((r) => r.id === id);
      if (next) void load(next, next.hours[0]).catch(() => {});
    }
    for (const h of place.hours) void load(place, h).catch(() => {});
  }

  /** The plan, drawn the way it lies on the ground: north is up. */
  function drawPlan() {
    const [ox, oy] = tour.origin;
    const [tx, ty] = tour.turn;
    /** @param {number[]} r u0 u1 v0 v1 */
    const rect = ([u0, u1, v0, v1]) => {
      const xs = [ox + tx * u0, ox + tx * u1];
      const ys = [oy + ty * v0, oy + ty * v1];
      return {
        x: Math.min(...xs),
        y: -Math.max(...ys),
        width: Math.abs(xs[1] - xs[0]),
        height: Math.abs(ys[1] - ys[0]),
      };
    };
    const all = rect([-2, 16, -2, 10]);
    const map = svg("svg", {
      viewBox: `${all.x - 0.4} ${all.y - 0.4} ${all.width + 0.8} ${all.height + 0.8}`,
      "aria-hidden": "true",
    });
    map.append(
      svg("rect", { ...all, class: "outside" }),
      svg("rect", { ...rect([0, 16, 0, 10]), class: "inside" }),
      ...LAYOUTS[tour.beds].walls.map((w) => svg("rect", { ...rect(w), class: "wall" })),
    );
    cone = svg("path", { d: "M0 0 L-1.9 -3 A3.6 3.6 0 0 1 1.9 -3 Z", class: "cone" });
    map.append(cone);
    for (const r of tour.rooms) {
      const [x, y] = toWorld(tour, r.at);
      const dot = svg("g", { "data-room": r.id });
      dot.append(
        svg("circle", { cx: x, cy: -y, r: 1.25, class: "reach" }),
        svg("circle", { cx: x, cy: -y, r: 0.42 }),
      );
      dot.addEventListener("click", () => void goTo(r, r.hours[0]));
      map.append(dot);
    }
    plan.replaceChildren(map);
    roomTabs.replaceChildren(
      ...tour.rooms.map((r) =>
        make("button", {
          type: "button",
          value: r.id,
          "aria-pressed": "false",
          text: r.name,
          onclick: () => void goTo(r, r.hours[0]),
        }),
      ),
    );
  }

  /** @param {string} home */
  async function enter(home) {
    const mine = ++visit;
    tour = TOURS.find((t) => t.home === home) ?? TOURS[0];
    [place, hour] = [tour.rooms[0], ENTRY[Number(tour.home)]];
    view ??= createPanorama(canvas);
    if (!view) {
      choose({ inside: null });
      const note = "This browser can't show the rooms in 3D. Try Chrome, Edge or Safari.";
      said.textContent = note;
      panel.querySelector(".walk-in")?.replaceWith(make("p", { text: note }));
      return;
    }
    document.body.classList.add("within");
    panel.dataset.asked = "no";
    stage.step("entering");
    const film = `film/walk-${tour.home}-${stage.shape()}.mp4`;
    if (!still) void reel(film).catch(() => {});
    const first = load(place, hour).catch(() => null);
    await stage.over(7, hour);
    if (mine !== visit) return;
    if (!still) await play(film, { focus: stage.floorFocus(), until: "50% 50%" });
    here = await first;
    if (mine !== visit) return;
    if (!here) {
      said.textContent = "The rooms didn't load. Check the connection and try again.";
      return choose({ inside: null });
    }
    eye = standing(place);
    Object.assign(look, { yaw: bearing(place), pitch: PITCH, wide: 1 });
    canvas.hidden = false;
    walk.hidden = false;
    resize();
    drawPlan();
    stage.step("inside");
    stage.details();
    settle();
    uncover();
    canvas.focus({ preventScroll: true });
  }
  const PITCH = (Math.atan2(1.22 - EYE, Math.hypot(4.45 - 1.3, 4.55 - 0.9)) * 180) / Math.PI;

  async function leave() {
    const mine = ++visit;
    const home = choice.floor === null; // straight back to the building, not to the floor
    walk.hidden = true;
    labels.replaceChildren();
    going = null;
    stage.step("entering");
    if (!still && !home)
      await play(`film/walk-${tour.home}-${stage.shape()}-back.mp4`, {
        focus: "50% 50%",
        until: stage.floorFocus(),
        started: () => (canvas.hidden = true),
        patience: 4000,
      });
    if (mine !== visit) return;
    canvas.hidden = true;
    document.body.classList.remove("within");
    for (const room of rooms.values()) void room.then((r) => view?.forget(r)).catch(() => {});
    rooms.clear();
    here = null;
    if (choice.floor !== null) stage.rest();
    else void stage.out();
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio, 2, 2200 / Math.max(1, canvas.clientWidth));
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    draw();
  }
  new ResizeObserver(() => canvas.hidden || resize()).observe(canvas);

  // Looking around: drag, wheel or pinch to come closer, arrow keys.
  /** @type {Map<number, PointerEvent>} */
  const fingers = new Map();
  canvas.addEventListener("pointerdown", (e) => {
    fingers.set(e.pointerId, e);
    canvas.setPointerCapture(e.pointerId);
    drift.yaw = drift.pitch = 0;
  });
  canvas.addEventListener("pointermove", (e) => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    if (fingers.size === 2) {
      const other = /** @type {PointerEvent} */ (
        [...fingers.values()].find((f) => f.pointerId !== e.pointerId)
      );
      const [was, is] = [last, e].map((f) =>
        Math.hypot(f.clientX - other.clientX, f.clientY - other.clientY),
      );
      closer(is / Math.max(1, was));
    } else {
      const degrees = 114.6 / (zoom()[0] * canvas.clientWidth);
      drift.yaw = -(e.clientX - last.clientX) * degrees;
      drift.pitch = (e.clientY - last.clientY) * degrees;
      again();
    }
    fingers.set(e.pointerId, e);
  });
  for (const end of ["pointerup", "pointercancel"])
    canvas.addEventListener(end, (e) => {
      if (e instanceof PointerEvent) fingers.delete(e.pointerId);
    });
  /** @param {number} by */
  function closer(by) {
    look.wide = Math.max(0.8, Math.min(2.4, look.wide * by));
    draw();
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      closer(Math.exp(-e.deltaY / 900));
    },
    { passive: false },
  );
  canvas.addEventListener("keydown", (e) => {
    const steps = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 2], ArrowDown: [0, -2] };
    const step = steps[/** @type {keyof typeof steps} */ (e.key)];
    if (!step) return;
    e.preventDefault();
    [drift.yaw, drift.pitch] = still ? [step[0] * 4, step[1] * 4] : step;
    again();
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !choice.inside) return;
    if (panel.dataset.asked === "yes") ask(false);
    else choose({ inside: null });
  });

  /** Opens or closes the home's details over the room. @param {boolean} open @param {string} [target] */
  function ask(open, target) {
    panel.dataset.asked = open ? "yes" : "no";
    stage.details();
    const visit = panel.querySelector("details");
    if (visit && target) visit.open = true;
    // Only the sheet moves, never the page behind it.
    const goal = panel.querySelector(target ?? "h2");
    if (open && goal)
      panel.scrollTop += goal.getBoundingClientRect().top - panel.getBoundingClientRect().top - 16;
  }
  el("leave", HTMLButtonElement).addEventListener("click", () => choose({ inside: null }));
  el("details", HTMLButtonElement).addEventListener("click", () =>
    ask(panel.dataset.asked !== "yes"),
  );
  el("visit", HTMLButtonElement).addEventListener("click", () => ask(true, ".visit"));

  onChoice((changed) => {
    if (!("inside" in changed)) return;
    if (choice.inside) void enter(choice.inside);
    else if (document.body.classList.contains("within")) void leave();
  });
  // The way in is fetched as soon as someone looks at a home it belongs to.
  onChoice((changed) => {
    if (!changed.home) return;
    const beds = homes.find((h) => h.id === changed.home)?.beds;
    if (beds && !still) void reel(`film/walk-${tourFor(beds).home}-${stage.shape()}.mp4`).catch(() => {}); // prettier-ignore
  });
}
