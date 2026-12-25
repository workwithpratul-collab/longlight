import { IS_DEMO } from "./config.js";
import { startOpening } from "./ui/opening.js";
import { el } from "./ui/dom.js";
import { startDevelopers, startList, startNight, startPlots } from "./ui/sections.js";
import { startStage } from "./ui/stage.js";
import { startWalk } from "./ui/walk.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.toggle("still", still);
el("demo", HTMLParagraphElement).hidden = !IS_DEMO;

const stage = startStage(still);
startWalk(stage, still);
startOpening(stage, still);
startList();
startPlots();
startDevelopers();
startNight();

const top = el("top", HTMLElement);
const first = el("stage", HTMLElement);
const paint = () => top.classList.toggle("solid", first.getBoundingClientRect().bottom < 60);
addEventListener("scroll", paint, { passive: true });
paint();
