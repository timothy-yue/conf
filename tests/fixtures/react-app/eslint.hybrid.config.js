// Hybrid mode: oxlint runs every rule it can, ESLint runs the rest.
import { oxlint } from "@conf/config/eslint";
import { defineConfig } from "eslint/config";

import shared from "./eslint.config.js";
import oxlintConfig from "./oxlint.config.ts";

export default defineConfig(shared, oxlint(oxlintConfig));
