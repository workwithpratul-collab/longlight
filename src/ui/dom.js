/** @template {Element} T @param {string} id @param {new () => T} type @returns {T} */
export function el(id, type) {
  const node = document.getElementById(id);
  if (!(node instanceof type)) throw new Error(`Missing #${id}`);
  return node;
}

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} tag
 * @param {Record<string, string|boolean|((e: Event) => void)>} [props] text, onclick, or attributes
 * @param {(Node|string)[]} [children]
 * @returns {HTMLElementTagNameMap[K]}
 */
export function make(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "text") node.textContent = String(value);
    else if (typeof value === "function") node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, "");
    else if (value !== false) node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

/** @param {[string, string][]} rows */
export const facts = (rows) =>
  make(
    "dl",
    {},
    rows.flatMap(([k, v]) => [make("dt", { text: k }), make("dd", { text: v })]),
  );

/** Paints the travelled part of a slider. @param {HTMLInputElement} input */
export function fill(input) {
  const share = (Number(input.value) - Number(input.min)) / (Number(input.max) - Number(input.min));
  input.style.setProperty("--fill", `${share * 100}%`);
}

/** Marks one button of a group as chosen. @param {Element} group @param {string|null} value */
export function press(group, value) {
  for (const b of group.querySelectorAll("button"))
    b.setAttribute("aria-pressed", String(b.value === value));
}

/** @param {number} x @param {number} a @param {number} b 0 before a, 1 after b, smooth between */
export function ramp(x, a, b) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

const SVG = "http://www.w3.org/2000/svg";
/** @param {string} tag @param {Record<string,string|number>} props @param {string} [text] */
export function svg(tag, props, text) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(props)) node.setAttribute(k, String(v));
  if (text) node.textContent = text;
  return node;
}
