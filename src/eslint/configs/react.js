import eslintReact from "@eslint-react/eslint-plugin";
import stylistic from "@stylistic/eslint-plugin";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig } from "eslint/config";

import plugin from "../../eslint-plugin/index.js";
import { SOURCE_FILES } from "../globs.js";

/**
 * The plugin's own types describe its legacy and flat presets in a shape
 * ESLint's `Plugin` type does not accept; the rules themselves are fine.
 *
 * @type {import("eslint").ESLint.Plugin}
 */
const reactHooksPlugin = /** @type {never} */ (reactHooks);

/**
 * The hooks preset with the React Compiler rules, every rule an error: a
 * warning nobody has to fix is noise.
 */
const HOOKS_RULES = Object.fromEntries(
  Object.keys(reactHooks.configs.flat["recommended-latest"].rules ?? {}).map((rule) => [
    rule,
    "error",
  ]),
);

/**
 * React layer. Add it after `base`.
 *
 * Applies to every source file rather than only `.tsx`: hooks and helpers in
 * plain `.ts` files import React too, and the rules are no-ops elsewhere.
 */
export const react = defineConfig({
  name: "@conf/config/react",
  files: SOURCE_FILES,
  plugins: {
    "@eslint-react": eslintReact,
    "@stylistic": stylistic,
    conf: plugin,
    "react-hooks": reactHooksPlugin,
  },
  rules: {
    // Hooks and the React Compiler's rules of React
    ...HOOKS_RULES,

    // Imports: React is a namespace, imported first.
    "conf/react-import-first": "error",
    "conf/react-namespace-import": "error",

    // Components: one exported component per file, props destructured from
    // an interface called `Props`.
    "conf/destructure-props": "error",
    "conf/one-component-per-file": "error",
    "conf/props-type-name": "error",

    // JSX
    "@eslint-react/no-array-index-key": "error",
    "@stylistic/jsx-curly-brace-presence": [
      "error",
      { props: "never", children: "never", propElementValues: "always" },
    ],
    "@stylistic/jsx-self-closing-comp": ["error", { component: true, html: true }],
    "conf/jsx-boolean-shorthand": "error",
  },
});
