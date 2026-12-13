import betterTailwind from "eslint-plugin-better-tailwindcss";
import { defineConfig } from "eslint/config";

import { SOURCE_FILES } from "../globs.js";

/**
 * Tailwind layer. Add it after `base` (and `react`).
 *
 * Class order is Prettier's job (`@conf/config/prettier/tailwind`), so this
 * layer only catches what a formatter cannot: classes that fight each other
 * and classes written twice. The project points the plugin at its Tailwind
 * entry stylesheet through `settings["better-tailwindcss"].entryPoint`.
 */
export const tailwind = defineConfig({
  name: "@conf/config/tailwind",
  files: SOURCE_FILES,
  plugins: {
    "better-tailwindcss": betterTailwind,
  },
  rules: {
    "better-tailwindcss/no-conflicting-classes": "error",
    "better-tailwindcss/no-duplicate-classes": "error",
  },
});
