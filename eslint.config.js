import { defineConfig, globalIgnores } from "eslint/config";

import oxlintConfig from "./oxlint.config.ts";
import { base, oxlint } from "./src/eslint/index.js";

// This repo lints itself with its own config, in hybrid mode: oxlint runs every
// rule it can and ESLint the rest. Fixtures are linted by the integration
// tests, with their own config, and are meant to contain errors.
export default defineConfig(
  globalIgnores(["tests/fixtures/**"]),
  base,
  {
    // Type declarations for modules whose public API is a default export.
    name: "repo/type-declarations",
    files: ["src/**/*.d.ts"],
    rules: { "no-restricted-exports": "off" },
  },
  oxlint(oxlintConfig),
);
