import { defineConfig } from "oxlint";

import { base } from "./src/oxlint/index.js";

export default defineConfig({
  extends: [base],
  ignorePatterns: ["tests/fixtures/**"],
  options: {
    typeAware: true,
    // Each tool owns its directives: `oxlint-disable` for rules oxlint runs,
    // `eslint-disable` for the rest. Both report unused ones.
    respectEslintDisableDirectives: false,
    reportUnusedDisableDirectives: "error",
  },
  overrides: [
    {
      // Type declarations for modules whose public API is a default export.
      files: ["src/**/*.d.ts"],
      plugins: ["import"],
      rules: { "import/no-default-export": "off" },
    },
  ],
});
