// Smooth scrolling and scroll-led motion, set up once for the whole page.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);
gsap.defaults({ ease: "power3.out", duration: 0.9 });

/** @type {Lenis|null} */
let lenis = null;

/** @param {boolean} still */
export function startMotion(still) {
  if (still) return;
  lenis = new Lenis({ lerp: 0.11, anchors: false });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((s) => lenis?.raf(s * 1000));
  gsap.ticker.lagSmoothing(0);
}
/** @param {string|HTMLElement} target @param {boolean} [now] straight there, without travelling */
export function travel(target, now = false) {
  const node = typeof target === "string" ? document.querySelector(target) : target;
  if (!(node instanceof HTMLElement)) return;
  if (lenis) lenis.scrollTo(node, { immediate: now, duration: 1.3, force: true });
  else node.scrollIntoView();
}
/** Holds the page still while something fills the screen. @param {boolean} held */
export const hold = (held) => (held ? lenis?.stop() : lenis?.start());

export { gsap, ScrollTrigger };
