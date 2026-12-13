# Prettier

```js
// prettier.config.js
export { default } from "@conf/config/prettier";
```

Two entry points:

| Entry point                      | For                                   | Source                                                    |
| -------------------------------- | ------------------------------------- | --------------------------------------------------------- |
| `@conf/config/prettier`          | Every project                         | [`src/prettier/index.js`](../src/prettier/index.js)       |
| `@conf/config/prettier/tailwind` | Tailwind projects: adds class sorting | [`src/prettier/tailwind.js`](../src/prettier/tailwind.js) |

Setup and overriding are covered in [integration.md](integration.md#4-prettier).

## Options

The config stays close to Prettier's defaults and writes every one of them out, so a change of defaults upstream cannot reformat every project at once.

| Option                          | Value        | Default? | Note                                                                  |
| ------------------------------- | ------------ | -------- | --------------------------------------------------------------------- |
| `printWidth`                    | `100`        | No (80)  | 80 wraps typed signatures and JSX props too eagerly                   |
| `trailingComma`                 | `"all"`      | Yes      | Cleaner diffs when a line is added to a list                          |
| `semi`                          | `true`       | Yes      |                                                                       |
| `singleQuote`, `jsxSingleQuote` | `false`      | Yes      | Double quotes in JS and JSX                                           |
| `quoteProps`                    | `as-needed`  | Yes      |                                                                       |
| `arrowParens`                   | `"always"`   | Yes      | `(x) => x`: adding a type or a second parameter is a smaller diff     |
| `bracketSpacing`                | `true`       | Yes      |                                                                       |
| `bracketSameLine`               | `false`      | Yes      | The `>` of a wrapped JSX tag goes on its own line                     |
| `objectWrap`                    | `"preserve"` | Yes      | An object stays expanded if you put a newline after its `{`           |
| `singleAttributePerLine`        | `false`      | Yes      | JSX attributes wrap only when the tag does not fit, then one per line |
| `experimentalTernaries`         | `false`      | Yes      | The standard ternary layout                                           |
| `experimentalOperatorPosition`  | `"end"`      | Yes      | A wrapped binary expression keeps its operator at the end of the line |
| `tabWidth`                      | `2`          | Yes      |                                                                       |
| `useTabs`                       | `false`      | Yes      |                                                                       |
| `endOfLine`                     | `"lf"`       | Yes      | Same bytes on every OS                                                |

One override: Markdown and MDX use `proseWrap: "preserve"`, so paragraphs are never hard-wrapped.

Blank lines between statements are Prettier's to keep, not to add: it preserves one blank line and collapses more. The ESLint configs require them in a few places (before `return`, around multi-line blocks), as described in [style.md](style.md#spacing-and-readability).

## Tailwind

```js
// prettier.config.js
import shared from "@conf/config/prettier/tailwind";

/** @type {import("prettier").Config} */
export default {
  ...shared,
  tailwindStylesheet: "./src/styles.css",
};
```

The shared config plus [`prettier-plugin-tailwindcss`](https://github.com/tailwindlabs/prettier-plugin-tailwindcss), which sorts classes in Tailwind's recommended order. It also sorts class strings passed to `clsx`, `cn`, `cva`, `cx`, `twJoin` and `twMerge`.

The plugin is a dependency of this package and is passed to Prettier as a module, so the project does not install it. The project does need `tailwindcss` itself, and with Tailwind v4 it points the plugin at its entry stylesheet with `tailwindStylesheet`.

To add another plugin, keep the shared one, last in the list as the Tailwind plugin requires:

```js
export default {
  ...shared,
  plugins: ["prettier-plugin-other", ...(shared.plugins ?? [])],
};
```

Import sorting is ESLint's job (`perfectionist/sort-imports`, which fixes automatically), so do not add an import-sorting Prettier plugin: it would fight the lint rule.

## How it is tested

[`tests/fixtures/prettier/input.tsx`](../tests/fixtures/prettier/input.tsx) is formatted with the shared config and compared with [`expected.tsx`](../tests/fixtures/prettier/expected.tsx). After changing an option on purpose, regenerate the expected file:

```sh
pnpm exec prettier --stdin-filepath input.tsx \
  < tests/fixtures/prettier/input.tsx > tests/fixtures/prettier/expected.tsx
```

The integration tests also check that the `react-app` fixture resolves the Tailwind config from its own `prettier.config.js`, that its sources are already formatted, and that Tailwind classes get sorted.
