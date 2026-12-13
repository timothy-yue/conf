import shared from "@conf/config/knip";

/** @type {import("knip").KnipConfig} */
export default {
  ...shared,
  entry: [
    "src/{valid,invalid,typecheck}/**/*.{ts,tsx}",
    "src/architecture/features/**/*.ts",
    "src/architecture/cycle-a.ts",
    // Referenced by tooling settings rather than imported.
    "eslint.hybrid.config.js",
    "src/styles.css",
  ],
};
