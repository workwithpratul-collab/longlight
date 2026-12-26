import { IS_DEMO } from "./config.js";
import { choose, choice } from "./state.js";
import { startDay } from "./ui/day.js";
import { startDevelopers, startNight } from "./ui/developers.js";
import { el } from "./ui/dom.js";
import { startMenu } from "./ui/menu.js";
import { startMotion, travel } from "./ui/motion.js";
import { startOpening } from "./ui/opening.js";
import { startPlots } from "./ui/plots.js";
import { startStage } from "./ui/stage.js";
import { startWalk } from "./ui/walk.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.toggle("still", still);
el("demo", HTMLParagraphElement).hidden = !IS_DEMO;

startMotion(still);
const stage = startStage(still);
startWalk(stage, still);
startMenu({
  home: () => void stage.home(),
  leave: () => choice.inside && choose({ inside: null }),
});
startDay({
  open: (home) => {
    travel("#stage");
    choose({ home });
  },
});
startPlots(still);
startDevelopers(still);
startNight();
startOpening(stage, still);
