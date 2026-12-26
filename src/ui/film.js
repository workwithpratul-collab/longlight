// One video element plays every camera move: the drop, floors lifting, the walk inside.
import { url } from "../scene/pictures.js";
import { el } from "./dom.js";

/** @type {Map<string, Promise<string>>} */
const reels = new Map();

/** Fetches a whole film ahead of time, so it plays without stopping. @param {string} path @returns {Promise<string>} */
export function reel(path) {
  let film = reels.get(path);
  if (!film) {
    film = fetch(url(path)).then(async (r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      return URL.createObjectURL(await r.blob());
    });
    film.catch(() => reels.delete(path));
    reels.set(path, film);
  }
  return film;
}

let turn = 0;
/** Stops whatever is playing and hides it. */
export function clear() {
  turn++;
  const video = el("film", HTMLVideoElement);
  video.pause();
  video.classList.remove("on");
}

/**
 * Plays a film over the picture. Resolves true when it has played to the end,
 * false when it was replaced, skipped or couldn't play, so the caller can go
 * straight to the last picture.
 * @param {string} path
 * @param {{focus:string, until?:string, ready?:() => void, started?:() => void, patience?:number}} how where the film sits in the frame
 * @returns {Promise<boolean>}
 */
export async function play(path, { focus, until = focus, ready, started, patience = 12000 }) {
  const mine = ++turn;
  const video = el("film", HTMLVideoElement);
  try {
    const source = await Promise.race([
      reel(path),
      new Promise((_, no) => setTimeout(() => no(new Error("too slow")), patience)),
    ]);
    if (mine !== turn) return false;
    video.classList.remove("on");
    video.style.transition = "none";
    video.style.objectPosition = focus;
    video.src = String(source);
    ready?.();
    await video.play();
    if (mine !== turn) return false;
    // Wait for a real frame on screen before covering the picture beneath.
    await new Promise((yes) =>
      "requestVideoFrameCallback" in video
        ? video.requestVideoFrameCallback(() => yes(null))
        : setTimeout(yes, 60),
    );
    if (mine !== turn) return false;
    if (until !== focus) {
      video.style.transition = `object-position ${video.duration}s ease-in-out`;
      video.style.objectPosition = until;
    }
    video.classList.add("on");
    started?.();
    if (!video.ended)
      await new Promise((yes) => {
        video.addEventListener("ended", yes, { once: true });
        video.addEventListener("pause", yes, { once: true });
        video.addEventListener("error", yes, { once: true });
      });
    return mine === turn && video.ended;
  } catch {
    return false;
  }
}
/** Uncovers the picture beneath once it is ready. */
export const uncover = () => el("film", HTMLVideoElement).classList.remove("on");
