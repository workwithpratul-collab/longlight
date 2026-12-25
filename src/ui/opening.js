// The first few seconds: above the clouds, one drop, then the tower is yours.
import { ARRIVAL, prepare } from "../scene/pictures.js";
import { el } from "./dom.js";
import { clear, play, reel, uncover } from "./film.js";

/** @param {ReturnType<typeof import("./stage.js").startStage>} stage @param {boolean} still */
export function startOpening(stage, still) {
  const name = el("name", HTMLHeadingElement);
  const pass = el("pass", HTMLButtonElement);
  let gone = false;
  let over = false;

  const finish = () => {
    if (over) return;
    over = true;
    for (const [type, fn] of starts) removeEventListener(type, fn);
    clear();
    document.body.classList.remove("opening");
    name.classList.add("gone");
    pass.remove();
    stage.arrive();
  };
  const go = async () => {
    if (gone || over) return;
    gone = true;
    const shape = stage.shape();
    void prepare(`day/${shape}/${ARRIVAL}.webp`);
    await play(`film/drop-${shape}.mp4`, {
      focus: stage.focus(shape),
      started: () => name.classList.add("gone"),
      patience: 20000,
    });
    if (over) return;
    await prepare(`day/${shape}/${ARRIVAL}.webp`);
    uncover();
    finish();
  };
  /** @param {Event} e */
  const wake = (e) => {
    if (e instanceof KeyboardEvent && (e.key === "Tab" || e.key === "Shift")) return;
    if (e.target instanceof Node && (pass.contains(e.target) || e.target instanceof HTMLAnchorElement)) return; // prettier-ignore
    void go();
  };
  /** @type {[string, (e: Event) => void][]} */
  const starts = ["wheel", "touchmove", "pointerdown", "keydown"].map((t) => [t, wake]);

  pass.addEventListener("click", finish);
  // Following a link to another part of the page also ends the opening.
  document.querySelector(".skip")?.addEventListener("click", finish);
  if (still || (location.hash && location.hash !== "#stage")) return finish();
  for (const [type, fn] of starts) addEventListener(type, fn, { passive: true });
  // It begins by itself once the film has arrived, if nobody has touched the page.
  reel(`film/drop-${stage.shape()}.mp4`)
    .then(() => setTimeout(go, 1800))
    .catch(() => {});
}
