// Above the clouds: the name, one button, and nothing moves until it is pressed.
// Then the name lifts away and the camera drops to the building.
import { cover } from "../scene/camera.js";
import { ARRIVAL, prepare } from "../scene/pictures.js";
import { el, make } from "./dom.js";
import { clear, play, reel, uncover } from "./film.js";
import { gsap, hold } from "./motion.js";

/** Where the near clouds begin in each picture, as a share of its height. */
const HORIZON = { wide: 0.372, tall: 0.443 };
/** On screens lower than the picture, its top is kept: the name needs the sky. */
const HIGH = { wide: 0.1, tall: 0.45 };

/** @param {ReturnType<typeof import("./stage.js").startStage>} stage @param {boolean} still */
export function startOpening(stage, still) {
  const intro = el("intro", HTMLDivElement);
  const name = el("name", HTMLHeadingElement);
  const sky = el("sky", HTMLImageElement);
  const clouds = el("clouds", HTMLImageElement);
  const explore = el("explore", HTMLButtonElement);
  const pass = el("pass", HTMLButtonElement);
  let begun = false;
  let over = false;

  const words = ["Long", "light"].map((word) =>
    make(
      "span",
      { "aria-hidden": "true" },
      [...word].map((c) => make("i", { text: c })),
    ),
  );
  name.append(...words);
  const letters = [...name.querySelectorAll("i")];

  /** The name runs from one edge of the screen to the other, and stands in the clouds. */
  function fit() {
    if (over) return;
    const [W, H] = [intro.clientWidth, intro.clientHeight];
    const shape = W / H < 0.8 ? "tall" : "wide";
    name.classList.toggle("stacked", shape === "tall");
    const lines = shape === "tall" ? 2 : 1;
    name.style.fontSize = "100px";
    for (const word of words) word.style.fontSize = "";
    const widths = words.map((n) => n.getBoundingClientRect().width);
    const width = lines === 2 ? widths[0] : widths[0] + widths[1];
    // On a phone both words are made equally wide, so the name still fills the screen.
    if (lines === 2) words[1].style.fontSize = `${widths[0] / widths[1]}em`;
    const size = Math.min((W * 0.92 * 100) / width, (H * 0.5) / lines);
    name.style.fontSize = `${size}px`;
    const [w, h] = shape === "tall" ? [1080, 1920] : [1920, 1080];
    const b = cover({ width: w, height: h }, W, H, [0.5, HIGH[shape]]);
    for (const layer of [sky, clouds]) layer.style.objectPosition = `50% ${HIGH[shape] * 100}%`;
    const horizon = b.y + b.h * HORIZON[shape];
    // The feet of the letters are in the cloud, the g hangs down into it.
    name.style.top = `${Math.max(H * 0.04, horizon - size * (0.74 + (lines - 1) * 1.02))}px`;
  }

  const finish = () => {
    if (over) return;
    over = true;
    clear();
    gsap.killTweensOf([...letters, clouds, explore]);
    document.body.classList.remove("opening");
    removeEventListener("resize", fit);
    // The page keeps its heading after the big name has gone.
    intro.replaceWith(make("h1", { class: "unseen", text: "Longlight: choose your home by its sunlight" })); // prettier-ignore
    pass.remove();
    stage.arrive();
  };

  async function go() {
    if (begun) return;
    begun = true;
    const shape = stage.shape();
    explore.disabled = true;
    explore.classList.add("waiting");
    const film = `film/drop-${shape}.mp4`;
    await Promise.race([reel(film).catch(() => {}), new Promise((r) => setTimeout(r, 20000))]);
    if (over) return;
    pass.hidden = false;
    gsap.to(explore, { autoAlpha: 0, y: 24, duration: 0.35 });
    // Falling: what is near rushes up and past.
    gsap.to(letters, { yPercent: -190, duration: 1.15, ease: "power3.in", stagger: { each: 0.035, from: "center" } }); // prettier-ignore
    gsap.to(name, { scale: 1.5, duration: 1.4, ease: "power2.in" });
    const last = prepare(`turn/${shape}/${ARRIVAL}/0.webp`);
    const video = el("film", HTMLVideoElement);
    await play(film, {
      focus: `50% ${HIGH[shape] * 100}%`,
      until: stage.focus(),
      ready: () => gsap.set(video, stage.flat),
      // The film begins with this very picture, so only the name stays above it.
      started: () => {
        intro.classList.add("live");
        gsap.to(clouds, { opacity: 0, scale: 1.3, yPercent: 9, duration: 0.95, ease: "power1.in" });
        gsap.to(video, { ...stage.close(), duration: 1.9, delay: Math.max(0, video.duration - 1.95), ease: "power1.inOut" }); // prettier-ignore
      },
      patience: 1000,
    });
    if (over) return;
    await last;
    uncover();
    finish();
  }

  explore.addEventListener("click", () => void go());
  pass.addEventListener("click", finish);
  // Following a link to another part of the page also ends the opening.
  document.querySelector(".skip")?.addEventListener("click", finish);
  if (still || /^#(home-|list|plots|developers|night)/.test(location.hash)) return finish();

  hold(true);
  fit();
  addEventListener("resize", fit);
  void document.fonts.ready.then(fit);
  gsap.from(letters, {
    yPercent: 62,
    opacity: 0,
    duration: 1.5,
    ease: "power3.out",
    stagger: 0.07,
  });
  gsap.from(explore, { opacity: 0, y: 14, duration: 0.8, delay: 0.7, clearProps: "all" });
  // The pointer looks around a little: the clouds are nearer than the name.
  const move = [
    gsap.quickTo(name, "x", { duration: 1.1 }),
    gsap.quickTo(clouds, "x", { duration: 1.1 }),
    gsap.quickTo(clouds, "y", { duration: 1.1 }),
  ];
  gsap.set(clouds, { scale: 1.03 });
  intro.addEventListener("pointermove", (e) => {
    if (begun || e.pointerType !== "mouse") return;
    const [x, y] = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5];
    move[0](x * 14);
    move[1](x * -26);
    move[2](y * -12);
  });
  // Fetched while the name is being read, so pressing the button answers at once.
  void reel(`film/drop-${stage.shape()}.mp4`).catch(() => {});
  void prepare(`turn/${stage.shape()}/${ARRIVAL}/0.webp`);
}
