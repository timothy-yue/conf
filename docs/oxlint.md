# oxlint

```ts
import { base, react, tailwind } from "@conf/config/oxlint";
```

[oxlint](https://oxc.rs/docs/guide/usage/linter) is a linter written in Rust, many times faster than ESLint. The three presets are the ESLint configs of the same name, translated: one style, two engines.

Source: [`src/oxlint/`](../src/oxlint). The presets are JSON files generated from the ESLint configs, so they cannot drift (see [How the presets are made](#how-the-presets-are-made)).

## Three ways to run it

| Setup                    | Runs                                                              | Use when                                                 |
| ------------------------ | ----------------------------------------------------------------- | -------------------------------------------------------- |
| ESLint only              | Everything                                                        | You don't want oxlint                                    |
| **Hybrid** (recommended) | oxlint runs every rule it can, then ESLint runs the rest          | You want oxlint's speed and the complete rule set        |
| oxlint only              | Everything except the [ESLint-only rules](#what-only-eslint-runs) | Speed matters more than naming and a few stricter checks |

## Setup

```sh
pnpm add -D @conf/config oxlint oxlint-tsgolint
```

`oxlint-tsgolint` runs the type-aware rules. Leave it out, and `typeAware` below, to skip them.

Create `oxlint.config.ts` at the project root. It must be `.ts`: oxlint looks for `oxlint.config.ts` and `.oxlintrc.json`, not `oxlint.config.js`. Loading it needs Node 22.18 or later, for type stripping.

```ts
import { base, react, tailwind } from "@conf/config/oxlint";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base, react, tailwind],
  options: {
    typeAware: true,
    respectEslintDisableDirectives: false,
    reportUnusedDisableDirectives: "error",
  },
  settings: {
    // Only with the `tailwind` preset.
    "better-tailwindcss": { entryPoint: "src/styles.css" },
  },
});
```

| Option                                   | Why                                                                              |
| ---------------------------------------- | -------------------------------------------------------------------------------- |
| `typeAware: true`                        | Runs the typescript-eslint type-checked rules through `oxlint-tsgolint`          |
| `respectEslintDisableDirectives: false`  | Each tool owns its own directives. See [Disable directives](#disable-directives) |
| `reportUnusedDisableDirectives: "error"` | A stale `oxlint-disable` is an error, like a stale `eslint-disable` in ESLint    |

### Hybrid mode

Run oxlint, then ESLint with the `oxlint()` layer added last:

```js
// eslint.config.js
import { base, oxlint, react, tailwind } from "@conf/config/eslint";
import { defineConfig } from "eslint/config";

import oxlintConfig from "./oxlint.config.ts";

export default defineConfig(
  base,
  react,
  tailwind,
  { settings: { "better-tailwindcss": { entryPoint: "src/styles.css" } } },
  oxlint(oxlintConfig),
);
```

```json
{ "scripts": { "lint": "oxlint && eslint ." } }
```

`oxlint(config)` reads the project's oxlint config and switches off, file glob by file glob, every ESLint rule that config runs. ESLint is left with the rules below, so it does far less work, and no problem is reported twice.

Importing `./oxlint.config.ts` from `eslint.config.js` needs `"allowImportingTsExtensions": true` in the tsconfig that covers the config files, if they are type-checked.

## What only ESLint runs

These rules from the ESLint configs have no oxlint equivalent yet: oxlint either does not implement them or has them only in its unstable nursery. Hybrid mode leaves them to ESLint; oxlint alone skips them.

| Rule                                                                        | Files       |
| --------------------------------------------------------------------------- | ----------- |
| `@typescript-eslint/naming-convention`                                      | TypeScript  |
| `@typescript-eslint/prefer-destructuring`                                   | TypeScript  |
| `@typescript-eslint/no-unnecessary-condition`                               | TypeScript  |
| `@typescript-eslint/prefer-optional-chain`                                  | TypeScript  |
| `no-undef-init`, `no-unreachable-loop`, `no-useless-assignment`, `no-octal` | All         |
| `no-undef`, `no-dupe-args`                                                  | JavaScript  |
| `react-hooks/config`, `react-hooks/gating`                                  | All (React) |

To see the list for a given file, ask ESLint for the resolved config of a file under the hybrid config: `npx eslint --print-config src/app.tsx` and look for the rules that are not off (`0`).

## Disable directives

oxlint and ESLint both read `eslint-disable` comments by default. In hybrid mode that goes wrong: a directive for a rule oxlint runs looks unused to ESLint (which has the rule off), and `eslint --fix` deletes it. oxlint also counts a directive for a rule it does not know as unused.

So each tool owns its own directives:

```ts
// oxlint-disable-next-line no-console -- CLI output.
console.log(result);

// eslint-disable-next-line @typescript-eslint/naming-convention -- Matches the API.
const user_id = payload.user_id;
```

Use `oxlint-disable` for a rule oxlint runs and `eslint-disable` for an [ESLint-only rule](#what-only-eslint-runs). With `respectEslintDisableDirectives: false`, oxlint ignores `eslint-disable` comments, and both tools report directives that suppress nothing.

## Project overrides

An override in `eslint.config.js` does not reach oxlint. Write it in both configs, or only in `oxlint.config.ts` for a rule oxlint runs (in hybrid mode, `oxlint()` switches the ESLint copy off anyway).

An oxlint override that switches off a rule from one of oxlint's built-in plugins must list that plugin, or oxlint ignores it:

```ts
overrides: [
  {
    files: ["src/legacy/**"],
    plugins: ["import"],
    rules: { "import/no-default-export": "off" },
  },
],
```

Rule names differ where oxlint uses a native rule in place of the ESLint one:

| ESLint                                | oxlint                           |
| ------------------------------------- | -------------------------------- |
| `no-restricted-exports`               | `import/no-default-export`       |
| `@eslint-react/no-array-index-key`    | `react/no-array-index-key`       |
| `@stylistic/jsx-curly-brace-presence` | `react/jsx-curly-brace-presence` |
| `@stylistic/jsx-self-closing-comp`    | `react/self-closing-comp`        |
| `conf/jsx-boolean-shorthand`          | `react/jsx-boolean-value`        |
| `react-hooks/<rule>`                  | `react/<rule>`                   |
| `@typescript-eslint/<rule>`           | `typescript/<rule>`              |

Rules run as JS plugins keep their ESLint names: `conf/…`, `@stylistic/…`, `perfectionist/…`, `better-tailwindcss/…`.

## Nested configs

oxlint also loads every `oxlint.config.ts` and `.oxlintrc.json` below the root, and `typeAware` is allowed only in the root config. In a repo that contains other projects' configs, such as test fixtures, run `oxlint --disable-nested-config`. A monorepo with one root config needs nothing.

## How the presets are made

`pnpm generate:oxlint` runs [`scripts/generate-oxlint.js`](../scripts/generate-oxlint.js), which:

1. Translates each ESLint config with [`@oxlint/migrate`](https://www.npmjs.com/package/@oxlint/migrate), with JS plugins and type-aware rules on.
2. Adds back what the migrator skips but oxlint can run: `perfectionist/sort-imports` and `sort-imports` (the migrator defers import sorting to oxfmt), and `import/no-default-export` with the `DEFAULT_EXPORT_FILES` exemption in place of the nursery `no-restricted-exports`.
3. Names each JS plugin after its ESLint namespace (`conf`, `@stylistic`, `perfectionist`, `better-tailwindcss`), so a rule has the same name in both tools.
4. Swaps in the native rules in [`src/oxlint/equivalents.js`](../src/oxlint/equivalents.js), which are faster than their JS-plugin originals and take the same options.
5. Writes `src/oxlint/{base,react,tailwind}.json`, formatted with the repo's Prettier config.

[`src/oxlint/index.js`](../src/oxlint/index.js) loads the JSON and resolves each JS plugin to an absolute path inside this package, so the project does not install the plugins itself.

The integration tests regenerate the presets into a temporary directory and fail if they differ from the committed ones. They also lint the fixture three ways and compare: oxlint must report what ESLint alone reports, apart from the ESLint-only rules, and hybrid ESLint must report only those.

## Caveats

- oxlint's JS plugin support, which runs the `conf`, `@stylistic`, `perfectionist` and `better-tailwindcss` rules, is still marked alpha upstream.
- `oxlint --fix` applies one pass of fixes per run. Run it again if a fix exposes another.
- The JSON presets are generated. Edit the ESLint config under `src/eslint/`, then run `pnpm generate:oxlint`.
