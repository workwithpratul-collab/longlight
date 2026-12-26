// The building on its own: drag to turn it, point or slide a thumb to choose a
// floor. The chosen floor keeps its light while everything around it dims.
import { FLOORS } from "../domain/homes.js";
import { cover, inside, turned } from "../scene/camera.js";
import { band, front, place } from "../scene/tower.js";
import { createTurn, settled, shorter, sideAt, STEPS } from "../scene/turn.js";
import { ARRIVAL, picture, prepare, two, url } from "../scene/pictures.js";
import { homes } from "../state.js";
import { el, make } from "./dom.js";
import { reel } from "./film.js";
import { gsap } from "./motion.js";

/** @typedef {import("../domain/homes.js").Home} Home */
/** @typedef {{W:number, H:number, shape:"wide"|"tall"}} Size */
const HOLD = 150; // a thumb resting this long means "choose", not "scroll"
const FOCUS = /** @type {[number, number]} */ ([0.53, 0.46]);

/**
 * @param {{canvas:HTMLCanvasElement, g:CanvasRenderingContext2D, size:() => Size, active:() => boolean, open:(floor:number) => void, still:boolean}} on
 */
export function createBuilding({ canvas, g, size, active, open, still }) {
  const count = el("count", HTMLDivElement);
  const digits = el("reel", HTMLSpanElement);
  const about = el("about", HTMLSpanElement);
  const hint = el("hint", HTMLParagraphElement);
  const thumb = el("thumb", HTMLSpanElement);
  const rail = el("rail", HTMLDivElement);
  const touch = matchMedia("(pointer: coarse)").matches;

  const now = {
    deg: 0,
    time: ARRIVAL,
    /** The light coming in, and how far. */
    next: 0,
    fade: 0,
    /** The marked strip glides: where it is, and how strongly it shows. */
    floor: 6,
    mark: 0,
    /** Homes with the chosen light. */
    glow: 0,
  };
  /** @type {number|null} */
  let aimed = null;
  /** @type {Home[]} */
  let lit = [];
  let cool = false;
  let speed = 0;
  let heading = 0;
  let ticking = 0;
  /** @type {gsap.core.Tween|null} */
  let spin = null;
  /** @type {gsap.core.Timeline|null} */
  let lesson = null;
  let learned = false;
  let taught = false;

  const turn = createTurn(() => active() && again());
  digits.append(
    ...Array.from({ length: FLOORS }, (_, i) => make("span", { text: String(FLOORS - i) })),
  );

  const again = () => void (ticking ||= requestAnimationFrame(tick));

  /** Everything that eases towards its place, once a frame, and stops when settled. */
  function tick() {
    ticking = 0;
    if (!active()) return;
    if (Math.abs(speed) > 0.12) {
      now.deg += speed;
      speed *= 0.945;
      heading = Math.sign(speed);
    } else if (!hand) {
      // The last bit of the turn ends on a side with a sharp picture.
      const rest = settled(now.deg) - now.deg;
      if (Math.abs(rest) > 0.02) now.deg += still ? rest : rest * 0.16;
      else {
        now.deg += rest;
        speed = heading = 0;
        turn.near(size().shape, now.time, now.deg);
      }
    }
    const goal = aimed === null ? 0 : 1;
    const ease = still ? 1 : 0.2;
    if (aimed !== null) now.floor += (aimed - now.floor) * (now.mark < 0.05 ? 1 : ease);
    now.mark += (goal - now.mark) * ease;
    if (Math.abs(goal - now.mark) < 0.004) now.mark = goal;
    draw();
    if (
      speed ||
      heading ||
      now.mark !== goal ||
      (aimed !== null && Math.abs(aimed - now.floor) > 0.003)
    )
      again();
  }

  const camera = (/** @type {number} */ side) => turned(size().shape, (side / STEPS) * 360);
  /** Where the picture sits on the screen. */
  function box() {
    const { W, H } = size();
    return cover(camera(0), W, H, FOCUS);
  }
  /** @param {[number,number][][]} shapes */
  function trace(shapes) {
    g.beginPath();
    for (const s of shapes) {
      s.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
    }
  }

  /** @type {{image:CanvasImageSource, side:number}|null} */
  let last = null;
  function draw() {
    const { W, H, shape } = size();
    if (!W) return;
    const best = turn.at(shape, now.time, now.deg, heading);
    // While a side is still arriving, the one on screen stays.
    if (best) last = best;
    const b = box();
    if (!last) {
      const first = picture(`turn/${shape}/${ARRIVAL}/0.webp`, again);
      if (first.complete && first.naturalWidth) g.drawImage(first, b.x, b.y, b.w, b.h);
      return;
    }
    const { image, side } = last;
    const cam = camera(side);
    g.drawImage(image, b.x, b.y, b.w, b.h);
    if (now.fade > 0) {
      const coming = turn.at(shape, now.next, now.deg, 0);
      if (coming) {
        g.globalAlpha = now.fade;
        g.drawImage(coming.image, b.x, b.y, b.w, b.h);
        g.globalAlpha = 1;
      }
    }
    const strips = now.mark > 0.01 ? place(cam, b, band(now.floor, cam)) : [];
    const shade = Math.max(now.mark * 0.46, now.glow * 0.42);
    if (shade > 0.005) {
      g.fillStyle = `rgb(32 51 62 / ${shade})`;
      g.fillRect(0, 0, W, H);
    }
    if (now.glow > 0.01) {
      // Trees stand in front of the first floor, so it isn't marked.
      const seen = lit.flatMap((h) => {
        if (h.floor === 1) return [];
        const rising = Math.max(0, Math.min(1, now.glow * 1.9 - (h.floor / FLOORS) * 0.9));
        const faces = facingCamera(cam, h) && rising > 0 ? place(cam, b, [front(h)]) : [];
        return faces.map((s) => ({ s, rising }));
      });
      for (const { s, rising } of seen) {
        g.save();
        trace([s]);
        g.clip();
        g.globalAlpha = rising;
        g.drawImage(image, b.x, b.y, b.w, b.h);
        g.restore();
        trace([s]);
        // Yellow only ever means sun, so homes chosen for their shade stay cool.
        const [tint, much] = cool ? ["225 238 246", 0.2] : ["255 214 140", 0.24];
        g.fillStyle = `rgb(${tint} / ${much * rising * (1 - now.mark * 0.6)})`;
        g.fill();
      }
    }
    if (strips.length) {
      g.save();
      trace(strips);
      g.clip();
      g.globalAlpha = now.mark;
      g.drawImage(image, b.x, b.y, b.w, b.h);
      g.restore();
      g.strokeStyle = `rgb(255 255 255 / ${0.95 * now.mark})`;
      g.lineWidth = 2;
      for (const [a, c, d, e] of strips)
        for (const [p, q] of [[a, c], [d, e]]) { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); } // prettier-ignore
    }
    tell(strips);
  }
  /** @param {import("../scene/camera.js").Camera} cam @param {Home} h */
  function facingCamera(cam, h) {
    const [x, y] = [cam.from[0] - 24, cam.from[1] - 20];
    return { south: -y > 14, north: y > 14, west: -x > 20, east: x > 20 }[h.facing];
  }

  /** The big number rolls to the floor and stands beside it. @param {[number,number][][]} strips */
  function tell(strips) {
    count.style.opacity = String(now.mark);
    if (!strips.length) return;
    digits.style.transform = `translateY(${-((FLOORS - now.floor) / FLOORS) * 100}%)`;
    const { shape, W } = size();
    if (shape === "tall" || W < 820) return void (count.style.transform = "");
    const points = strips.flat();
    const x = Math.min(...points.map((p) => p[0]));
    const near = points.filter((p) => p[0] < x + 2);
    const y = near.reduce((s, p) => s + p[1], 0) / near.length;
    g.strokeStyle = `rgb(255 255 255 / ${0.8 * now.mark})`;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x - 6, y);
    g.lineTo(x - 54, y);
    g.stroke();
    count.style.transform = `translate(calc(${x - 74}px - 100%), calc(${y}px - 50%))`;
  }

  /** Marks a floor, or none. @param {number|null} floor */
  function aim(floor) {
    if (floor === aimed) return;
    aimed = floor;
    if (floor !== null) {
      const free = homes.filter((h) => h.floor === floor && h.status === "available");
      about.replaceChildren(
        make("b", { text: free.length ? `${free.length} of 4 free` : "All taken" }),
        ...(free.length
          ? [make("span", { text: `from ₹${Math.min(...free.map((h) => h.priceLakh))} lakh` })]
          : []),
      );
      if (!still) void reel(`film/lift/${size().shape}/${two(floor)}.mp4`).catch(() => {});
    }
    again();
  }

  /** The floor under a point, or null. @param {number} x @param {number} y */
  function floorAt(x, y) {
    if (!last) return null;
    const cam = camera(last.side);
    const b = box();
    for (let f = FLOORS; f >= 1; f--)
      if (place(cam, b, band(f, cam)).some((s) => inside(s, x, y))) return f;
    return null;
  }
  /** The floor level with a thumb, however far to the side it is. @param {number} y */
  function floorBeside(y) {
    const cam = camera(last?.side ?? 0);
    const b = box();
    let best = 1;
    let gap = Infinity;
    for (let f = 1; f <= FLOORS; f++) {
      const points = place(cam, b, band(f, cam)).flat();
      const middle = points.reduce((s, p) => s + p[1], 0) / points.length;
      if (Math.abs(middle - y) < gap) [best, gap] = [f, Math.abs(middle - y)];
    }
    return best;
  }

  // --- hands on the building

  /** @type {{id:number, x:number, y:number, lastX:number, mode:"wait"|"turn"|"slide", timer:number, at:number, touch:boolean}|null} */
  let hand = null;
  const spot = (/** @type {PointerEvent} */ e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (!active() || e.button) return;
    const [x, y] = spot(e);
    spin?.kill();
    speed = heading = 0;
    endLesson();
    hand = { id: e.pointerId, x, y, lastX: x, mode: "wait", timer: 0, at: e.timeStamp, touch: e.pointerType === "touch" }; // prettier-ignore
    if (hand.touch)
      hand.timer = window.setTimeout(() => {
        if (hand?.mode !== "wait") return;
        hand.mode = "slide";
        document.body.classList.add("sliding");
        aim(floorBeside(hand.y));
        navigator.vibrate?.(12);
      }, HOLD);
    void turn.fetch(size().shape, now.time);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!active()) return;
    const [x, y] = spot(e);
    if (!hand) {
      if (e.pointerType === "mouse") {
        const floor = floorAt(x, y);
        canvas.style.cursor = floor ? "pointer" : "grab";
        if (floor) {
          endLesson();
          if (!learned) setTimeout(gotIt, 1800);
        }
        if (!lesson) aim(floor);
      }
      return;
    }
    if (e.pointerId !== hand.id) return;
    const [dx, dy] = [x - hand.x, y - hand.y];
    if (hand.mode === "wait" && Math.hypot(dx, dy) > 7) {
      clearTimeout(hand.timer);
      // Up and down scrolls the page; sideways turns the building.
      if (hand.touch && Math.abs(dy) > Math.abs(dx)) return void (hand = null);
      hand.mode = "turn";
      if (!hand.touch) gotIt();
      aim(null);
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
    }
    if (hand.mode === "turn") {
      speed = 0;
      const step = (hand.lastX - x) * (hand.touch ? 0.42 : 0.24);
      now.deg += step;
      heading = Math.sign(step) || heading || 1;
      hand.at = e.timeStamp;
      speed = step;
      draw();
      speed = 0;
      pushed = step;
    }
    if (hand.mode === "slide") {
      hand.y = y;
      const away = x < 14 || x > size().W - 14;
      count.classList.toggle("off", away);
      const floor = floorBeside(y);
      if (floor !== aimed) {
        aim(floor);
        navigator.vibrate?.(6);
      }
    }
    hand.lastX = x;
  });
  let pushed = 0;
  /** @param {PointerEvent} e */
  function lift(e) {
    if (!hand || e.pointerId !== hand.id) return;
    const was = hand;
    clearTimeout(was.timer);
    hand = null;
    document.body.classList.remove("sliding");
    canvas.style.cursor = "grab";
    if (was.mode === "turn") {
      speed = still || e.timeStamp - was.at > 60 ? 0 : Math.max(-9, Math.min(9, pushed));
      heading ||= 1;
      return again();
    }
    const cancelled = e.type === "pointercancel" || count.classList.contains("off");
    count.classList.remove("off");
    if (cancelled) return aim(null);
    const floor = was.mode === "slide" ? aimed : floorAt(was.x, was.y);
    if (floor) {
      gotIt();
      navigator.vibrate?.(18);
      open(floor);
    } else aim(null);
  }
  canvas.addEventListener("pointerup", lift);
  canvas.addEventListener("pointercancel", lift);
  canvas.addEventListener("pointerleave", () => !hand && !lesson && aim(null));
  // Once a thumb is choosing or turning, the page must not scroll under it.
  canvas.addEventListener(
    "touchmove",
    (e) => hand && hand.mode !== "wait" && e.cancelable && e.preventDefault(),
    { passive: false },
  );
  canvas.addEventListener("contextmenu", (e) => active() && e.preventDefault());

  // The same choices as buttons, for keyboards and screen readers.
  rail.append(
    ...Array.from({ length: FLOORS }, (_, i) => FLOORS - i).map((floor) => {
      const free = homes.filter((h) => h.floor === floor && h.status === "available").length;
      return make("button", {
        type: "button",
        value: String(floor),
        text: `Floor ${floor}, ${free ? `${free} free` : "all taken"}`,
        onclick: () => open(floor),
        onfocus: () => {
          endLesson();
          aim(floor);
        },
        onblur: () => aim(null),
      });
    }),
  );
  rail.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -15, ArrowRight: 15 }[e.key];
    if (!step) return;
    e.preventDefault();
    void turnTo(settled(now.deg + step), 0.5);
  });

  // --- moving on its own, only when asked

  /** @param {number} deg @param {number} [seconds] @returns {Promise<void>} */
  function turnTo(deg, seconds) {
    const by = shorter(now.deg, deg);
    spin?.kill();
    speed = 0;
    if (Math.abs(by) < 1.3 || still) {
      now.deg = deg;
      heading = 0;
      draw();
      return Promise.resolve();
    }
    heading = Math.sign(by);
    return new Promise((done) => {
      spin = gsap.to(now, {
        deg: now.deg + by,
        duration: seconds ?? 0.5 + Math.abs(by) / 130,
        ease: "power2.inOut",
        onUpdate: draw,
        onComplete: () => {
          now.deg = ((deg % 360) + 360) % 360;
          heading = 0;
          draw();
          done();
        },
        onInterrupt: () => done(),
      });
    });
  }

  /** Lets the sun move to another hour. @param {number} time @param {number} [seconds] */
  async function light(time, seconds = 1.1) {
    if (time === now.time) return;
    const { shape } = size();
    void turn.fetch(shape, time);
    await prepare(`turn/${shape}/${time}/${sideAt(now.deg)}.webp`);
    gsap.killTweensOf(now, "fade");
    now.next = time;
    if (!still)
      await new Promise((done) => {
        gsap.fromTo(now, { fade: 0 }, { fade: 1, duration: seconds, ease: "sine.inOut", onUpdate: draw, onComplete: done, onInterrupt: done }); // prettier-ignore
      });
    if (now.next !== time) return;
    now.time = time;
    now.fade = 0;
    turn.near(shape, time, now.deg);
    last = null;
    draw();
  }

  /** Shows which homes get the chosen light. @param {Home[]} list @param {boolean} [shady] */
  function show(list, shady = false) {
    if (list.length) cool = shady;
    gsap.killTweensOf(now, "glow");
    if (list.length) lit = list;
    gsap.to(now, {
      glow: list.length ? 1 : 0,
      duration: still ? 0 : list.length ? 1.5 : 0.4,
      ease: "power1.out",
      onUpdate: () => active() && draw(),
    });
  }

  /** Shows once how a floor is chosen, on the building itself, until someone tries. */
  function teach() {
    if (learned || still || lesson) return;
    hint.textContent = touch ? "Hold, slide, let go" : "Point at a floor. Drag to turn.";
    hint.classList.add("on");
    if (taught) return; // the words stay, the demonstration runs once
    taught = true;
    const at = { floor: 3 };
    const follow = () => {
      aim(Math.round(at.floor));
      const cam = camera(last?.side ?? 0);
      const points = place(cam, box(), band(at.floor, cam)).flat();
      if (!points.length) return;
      const [x, y] = [0, 1].map((k) => points.reduce((s, p) => s + p[k], 0) / points.length);
      thumb.style.transform = `translate(${x}px, ${y}px)`;
    };
    lesson = gsap
      .timeline({ delay: 0.7, repeat: touch ? 2 : 0, repeatDelay: 2.2, onComplete: endLesson })
      .call(follow)
      .to(thumb, { opacity: touch ? 1 : 0, duration: 0.3 })
      .to(at, { floor: 10, duration: 2, ease: "sine.inOut", onUpdate: follow })
      .to(at, { floor: 7, duration: 0.9, ease: "sine.inOut", onUpdate: follow })
      .to(thumb, { opacity: 0, duration: 0.3 }, "+=0.35")
      .call(() => aim(null))
      .set(at, { floor: 3 });
  }
  /** Someone has got it, so the words can go. */
  function gotIt() {
    learned = true;
    hint.classList.remove("on");
  }
  function endLesson() {
    if (!lesson) return;
    lesson.kill();
    lesson = null;
    thumb.style.opacity = "0";
    aim(null);
  }

  return {
    draw,
    box,
    aim,
    light,
    show,
    turnTo,
    teach,
    /** The keyboard, mouse and thumb are all off the building. */
    rest() {
      endLesson();
      hint.classList.remove("on");
      hand = null;
      aimed = null;
      now.mark = 0;
      count.style.opacity = "0";
    },
    hideHint() {
      endLesson();
      hint.classList.remove("on");
    },
    /** Fetches the turn once the first picture is up, unless data is being saved. */
    warm() {
      const line = /** @type {{connection?: {saveData?: boolean}}} */ (navigator).connection;
      if (!line?.saveData) turn.near(size().shape, now.time, now.deg);
    },
    time: () => now.time,
    degrees: () => now.deg,
    /** Forget pictures of the other shape. */
    reshape: () => (last = null),
  };
}
export { url };
