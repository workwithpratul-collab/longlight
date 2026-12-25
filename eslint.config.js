import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["dist/", "open/", "test-results/", "playwright-report/"] },
  js.configs.recommended,
  {
    files: ["src/**/*.js"],
    languageOptions: { globals: globals.browser },
    rules: {
      eqeqeq: "error",
      "no-eval": "error",
      "no-implied-eval": "error",
      // Text goes in with textContent, so page data can never become markup.
      "no-restricted-properties": [
        "error",
        { property: "innerHTML", message: "Use textContent or createElement." },
        { property: "outerHTML", message: "Use textContent or createElement." },
        { property: "insertAdjacentHTML", message: "Use textContent or createElement." },
      ],
    },
  },
  {
    files: ["tools/**", "tests/**", "*.config.js"],
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
  },
];
