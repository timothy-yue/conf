/** @import { Config } from "prettier" */

import * as tailwindPlugin from "prettier-plugin-tailwindcss";

import base from "./index.js";

/**
 * The shared config plus Tailwind class sorting.
 *
 * The plugin is passed as a module rather than by name, so Prettier does not
 * have to resolve it from the consuming project: it is a dependency of this
 * package, not of the project. Tailwind v4 projects point it at their entry
 * stylesheet with `tailwindStylesheet`.
 *
 * @type {Config}
 */
const config = {
  ...base,
  // The plugin types its parsers as lazily loaded, which Prettier's `Plugin`
  // type does not model; Prettier itself supports it.
  plugins: [/** @type {import("prettier").Plugin} */ (/** @type {unknown} */ (tailwindPlugin))],
  tailwindFunctions: ["clsx", "cn", "cva", "cx", "twJoin", "twMerge"],
};

export default config;
