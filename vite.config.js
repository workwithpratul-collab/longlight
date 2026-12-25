import { defineConfig } from "vite";

// "npm run build:open" makes a copy that opens with a double-click, without a
// server. Browsers block module scripts there, so it uses a plain one.
const plain = {
  name: "plain-script",
  transformIndexHtml: {
    order: /** @type {const} */ ("post"),
    handler: (/** @type {string} */ html) =>
      html.replaceAll(" crossorigin", "").replace('<script type="module"', "<script defer"),
  },
};

// Relative base so the same build works on GitHub Pages and on a domain.
export default defineConfig(({ mode }) =>
  mode === "open"
    ? {
        base: "./",
        plugins: [plain],
        build: { outDir: "open", rollupOptions: { output: { format: "iife" } } },
      }
    : { base: "./" },
);
