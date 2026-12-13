# ESLint

```js
import { base, react, tailwind } from "@conf/config/eslint";
```

Each config is a flat-config array. Pass them to `defineConfig` in order and add project overrides after them. Setup is covered in [integration.md](integration.md#2-eslint), and what the rules add up to, with examples, in [style.md](style.md).

| Export                                                                    | Purpose                                                                                       |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `base`                                                                    | Strict baseline for every project                                                             |
| `react`                                                                   | React layer; add after `base`                                                                 |
| `tailwind`                                                                | Tailwind layer; add after `base`                                                              |
| `oxlint(config)`                                                          | Hybrid mode: switches off every rule the given oxlint config runs. See [oxlint.md](oxlint.md) |
| `plugin`                                                                  | The custom rules plugin, also at `@conf/config/eslint-plugin`                                 |
| `TS_FILES`, `JS_FILES`, `SOURCE_FILES`, `IGNORED`, `DEFAULT_EXPORT_FILES` | The globs the configs use, for writing matching overrides                                     |

The default export is `{ base, react, tailwind }`.

Every rule is an `error`. There are no warnings: a warning that nobody has to fix is noise. Unused `eslint-disable` comments and unused inline configs are errors too.

Prettier owns layout. The only layout rules here are blank lines between statements and comment spacing, which Prettier leaves alone, so they never fight the formatter and `eslint-config-prettier` is not needed.

## `base`

Source: [`src/eslint/configs/base.js`](../src/eslint/configs/base.js)

Five parts, each a named config object (visible in the ESLint config inspector):

| Name                                | Files                  | Contents                                                                                                                                        |
| ----------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `@conf/config/ignores`              | all                    | Global ignores: `node_modules`, `dist`, `build`, `out`, `coverage`, `.next`, `.turbo`, `.vercel`, `*.min.js`                                    |
| `@conf/config/base`                 | `SOURCE_FILES`         | `eslint:recommended` plus the rules below                                                                                                       |
| `@conf/config/base/javascript`      | `JS_FILES`             | Treated as tooling (configs, scripts): Node globals, `no-shadow`, `no-unused-vars` with `_` exempt                                              |
| `@conf/config/base/typescript`      | `TS_FILES`             | typescript-eslint `strictTypeChecked` and `stylisticTypeChecked`, with types from the nearest tsconfig (`projectService`), plus the rules below |
| `@conf/config/base/default-exports` | `DEFAULT_EXPORT_FILES` | Allows a default export in files a framework loads by it                                                                                        |

### All source files

| Group       | Rules                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Correctness | `array-callback-return`, `no-constructor-return`, `no-promise-executor-return`, `no-self-compare`, `no-template-curly-in-string`, `no-unmodified-loop-condition`, `no-unreachable-loop`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Footguns    | `eqeqeq`, `guard-for-in`, `no-alert`, `no-caller`, `no-console` (allows `warn` and `error`), `no-eval`, `no-extend-native`, `no-implicit-coercion`, `no-new-func`, `no-new-wrappers`, `no-param-reassign` (including properties), `no-proto`, `no-return-assign`, `no-sequences`, `no-var`, `radix`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Consistency | `arrow-body-style` (as needed), `curly` (always), `default-case-last`, `func-style` (declarations), `logical-assignment-operators` (including `if` statements), `new-cap` (for `new` only), `no-else-return`, `no-extra-bind`, `no-labels`, `no-lone-blocks`, `no-lonely-if`, `no-multi-assign`, `no-negated-condition`, `no-nested-ternary`, `no-object-constructor`, `no-undef-init`, `no-unneeded-ternary`, `no-useless-call`, `no-useless-computed-key`, `no-useless-concat`, `no-useless-rename`, `no-useless-return`, `object-shorthand`, `one-var` (never), `operator-assignment`, `prefer-arrow-callback`, `prefer-const`, `prefer-destructuring` (objects in declarations, not renamed), `prefer-exponentiation-operator`, `prefer-numeric-literals`, `prefer-object-has-own`, `prefer-object-spread`, `prefer-regex-literals`, `prefer-rest-params`, `prefer-spread`, `prefer-template`, `symbol-description`, `yoda` |
| Imports     | `perfectionist/sort-imports` (statement groups, see below), `sort-imports` (names within one statement only)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Spacing     | `@stylistic/padding-line-between-statements` (see below)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Comments    | `@stylistic/spaced-comment`, `capitalized-comments` (tool pragmas, URLs and follow-on lines exempt), [`conf/todo-format`](rules/todo-format.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

**Import groups**, separated by blank lines and sorted naturally, ignoring case: the `react` namespace import with `import type … from "react"` directly below it, side-effect imports, Node built-ins, packages, the `@/` alias, relative paths (parent, sibling and index together), then style imports. A type import sorts next to the value import from the same source. Configured as `IMPORT_ORDER` in the source.

**Blank lines**: before every `return`; after a run of declarations (none required inside the run); before and after every multi-line block statement; after directives and after imports. Configured as `PADDING`.

### TypeScript files

Added to the typescript-eslint presets:

| Rule                                                                                | Setting and reason                                                                                                                                             |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `consistent-type-imports`, `consistent-type-exports`, `no-import-type-side-effects` | Types use a separate `import type` statement, which pairs with `verbatimModuleSyntax` so no import is left behind at runtime by accident                       |
| `consistent-type-assertions`                                                        | `assertionStyle: "never"`: no `as`, except `as const`                                                                                                          |
| `explicit-module-boundary-types`                                                    | Exported functions declare their parameter and return types                                                                                                    |
| `naming-convention`                                                                 | camelCase values, PascalCase types and components, optional UPPER_CASE module constants, no `I`/`T` prefixes, boolean prefixes. See [style.md](style.md#names) |
| `strict-boolean-expressions`                                                        | No strings or numbers as conditions; nullable objects and nullable booleans are allowed                                                                        |
| `switch-exhaustiveness-check`                                                       | A new union member breaks the build at every `switch` that forgot it. A `default` counts as exhaustive                                                         |
| `no-shadow`                                                                         | Shadowed names hide bugs                                                                                                                                       |
| `prefer-readonly`                                                                   | Private members that never change say so                                                                                                                       |
| `promise-function-async`                                                            | A function returning a promise never throws synchronously                                                                                                      |
| `require-array-sort-compare`                                                        | No accidental lexicographic sort of numbers (string arrays are exempt)                                                                                         |
| `array-type` (`array-simple`)                                                       | `string[]` for simple element types, `Array<A \| B>` for the rest                                                                                              |
| `prefer-destructuring`                                                              | Type-aware replacement for the core rule, same options                                                                                                         |
| `method-signature-style` (`property`)                                               | Property signatures are checked strictly under `strictFunctionTypes`; method signatures are not                                                                |
| `default-param-last`, `no-unnecessary-qualifier`, `no-useless-empty-export`         | Tidiness                                                                                                                                                       |

Modules:

| Rule                                                   | Effect                                               |
| ------------------------------------------------------ | ---------------------------------------------------- |
| [`conf/filename-case`](rules/filename-case.md)         | kebab-case file names                                |
| [`conf/no-parent-imports`](rules/no-parent-imports.md) | No `../`; use the `@/` alias                         |
| [`conf/no-re-exports`](rules/no-re-exports.md)         | No barrels or other re-exports                       |
| `no-restricted-exports`                                | Named exports only, except in `DEFAULT_EXPORT_FILES` |

Tuned:

| Rule                            | Setting                                                                             |
| ------------------------------- | ----------------------------------------------------------------------------------- |
| `no-unused-vars`                | All arguments are checked; names starting with `_` are exempt, as are rest siblings |
| `restrict-template-expressions` | Numbers are allowed in template literals                                            |

### Files allowed a default export

`DEFAULT_EXPORT_FILES`, from [`src/eslint/globs.js`](../src/eslint/globs.js):

- Tool configs: `**/*.config.{ts,mts,cts,js,mjs,cjs}`
- Storybook: `**/*.stories.{ts,tsx,js,jsx}`
- Next.js App Router special files under `**/app/**`: `page`, `layout`, `template`, `loading`, `error`, `global-error`, `not-found`, `forbidden`, `unauthorized`, `default`, `opengraph-image`, `twitter-image`, `icon`, `apple-icon`, `sitemap`, `robots`, `manifest`
- Next.js Pages Router: `**/pages/**`
- Next.js root files: `middleware`, `proxy`, `instrumentation`

For another framework, add an override that turns `no-restricted-exports` off for its files (and `import/no-default-export` in the oxlint config, if you use oxlint).

## `react`

Source: [`src/eslint/configs/react.js`](../src/eslint/configs/react.js)

Applies to every source file, not only `.tsx`: hooks and helpers in `.ts` files import React too, and the rules do nothing in a file without React.

| Rule                                                             | Effect                                                                                                                                      |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `react-hooks/*`                                                  | Every rule of `eslint-plugin-react-hooks`' `recommended-latest`, as an error: rules of hooks, exhaustive deps, and the React Compiler rules |
| [`conf/react-namespace-import`](rules/react-namespace-import.md) | `import * as React from "react"`; named `import type` is allowed. Fixable                                                                   |
| [`conf/react-import-first`](rules/react-import-first.md)         | That import comes first, after directives and comments. Fixable                                                                             |
| [`conf/destructure-props`](rules/destructure-props.md)           | Props are destructured in the component's signature                                                                                         |
| [`conf/props-type-name`](rules/props-type-name.md)               | Props are typed `Props`, or `<Name>Props` for a component that is not the file's export                                                     |
| [`conf/one-component-per-file`](rules/one-component-per-file.md) | One exported component per file, compound components allowed; types may be exported too                                                     |
| [`conf/jsx-boolean-shorthand`](rules/jsx-boolean-shorthand.md)   | `<Input disabled />`, not `disabled={true}`. Fixable                                                                                        |
| `@stylistic/jsx-curly-brace-presence`                            | No braces around string props or children; JSX props always in braces. Fixable                                                              |
| `@stylistic/jsx-self-closing-comp`                               | Elements without children self-close, components and HTML alike. Fixable                                                                    |
| `@eslint-react/no-array-index-key`                               | No array index as `key`                                                                                                                     |

`eslint-plugin-react` is not used: it does not support ESLint 10. The JSX rules come from `@stylistic`, `@eslint-react` and this package's own plugin instead.

## `tailwind`

Source: [`src/eslint/configs/tailwind.js`](../src/eslint/configs/tailwind.js)

| Rule                                        | Effect                                  |
| ------------------------------------------- | --------------------------------------- |
| `better-tailwindcss/no-conflicting-classes` | `p-2 p-4` in one class list is an error |
| `better-tailwindcss/no-duplicate-classes`   | A class written twice is an error       |

Class order is left to [Prettier's Tailwind plugin](prettier.md#tailwind). The project tells the plugin where its Tailwind entry stylesheet is:

```js
export default defineConfig(base, react, tailwind, {
  settings: {
    "better-tailwindcss": { entryPoint: "src/styles.css" },
  },
});
```

## `oxlint(config)`

Source: [`src/eslint/configs/oxlint.js`](../src/eslint/configs/oxlint.js)

Hybrid mode, for projects that run oxlint first and ESLint second. Add it last, passing the project's oxlint config:

```js
import { base, oxlint, react } from "@conf/config/eslint";
import { defineConfig } from "eslint/config";

import oxlintConfig from "./oxlint.config.ts";

export default defineConfig(base, react, oxlint(oxlintConfig));
```

It switches off, per file glob, every ESLint rule that the oxlint config runs: native rules (through `eslint-plugin-oxlint`), rules that oxlint runs from the same ESLint plugin as a JS plugin, and ESLint rules that oxlint replaces with a native equivalent. Type-aware rules count as covered only when the oxlint config sets `options.typeAware`. What is left for ESLint is listed in [oxlint.md](oxlint.md#what-only-eslint-runs).

## Using a custom rule on its own

```js
import plugin from "@conf/config/eslint-plugin";

export default [
  {
    plugins: { conf: plugin },
    rules: { "conf/react-import-first": "error" },
  },
];
```

The ten rules and their pages are listed in the [README](../README.md#custom-rules).
