// The header: only the name, until someone reaches for the rest.
import { el } from "./dom.js";
import { hold, travel } from "./motion.js";

/** @param {{home: () => void, leave: () => void}} to home shows the whole building; leave steps out of a home first */
export function startMenu({ home, leave }) {
  const top = el("top", HTMLElement);
  const burger = el("burger", HTMLButtonElement);
  const menu = el("menu", HTMLDialogElement);

  burger.addEventListener("click", () => {
    menu.showModal();
    burger.setAttribute("aria-expanded", "true");
    hold(true);
  });
  el("shut", HTMLButtonElement).addEventListener("click", () => menu.close());
  menu.addEventListener("close", () => {
    burger.setAttribute("aria-expanded", "false");
    hold(false);
  });

  document.addEventListener("click", (e) => {
    const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
    const where = link?.getAttribute("href");
    if (!where) return;
    e.preventDefault();
    if (menu.open) menu.close();
    hold(false);
    if (where === "#stage") return home();
    leave();
    const section = document.querySelector(where);
    if (!(section instanceof HTMLElement)) return;
    travel(section);
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  });

  // The links come out when the pointer is near the top, and go when it leaves.
  addEventListener(
    "pointermove",
    (e) => top.classList.toggle("near", e.pointerType === "mouse" && e.clientY < 96),
    { passive: true },
  );

  // Going down hides the name, going up brings it back. Its colour follows what is behind it.
  let was = 0;
  const behind = [...document.querySelectorAll("main > section, footer")];
  const paint = () => {
    const y = scrollY;
    if (Math.abs(y - was) > 6) {
      top.classList.toggle("away", y > was && y > innerHeight * 0.5);
      was = y;
    }
    const under = behind.find((s) => s.getBoundingClientRect().bottom > 40);
    const sky = (under instanceof HTMLElement && under.dataset.sky) || "light";
    if (top.dataset.sky !== sky) top.dataset.sky = sky;
  };
  addEventListener("scroll", paint, { passive: true });
  const watch = new MutationObserver(paint);
  for (const s of behind) watch.observe(s, { attributeFilter: ["data-sky"] });
  paint();
}
