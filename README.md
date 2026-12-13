# @conf/config

One coding style for TypeScript and React projects, enforced by every tool that can check it, configured once and shared:

| What                      | Entry point                                               | Docs                                     |
| ------------------------- | --------------------------------------------------------- | ---------------------------------------- |
| The style itself          |                                                           | [docs/style.md](docs/style.md)           |
| ESLint configs            | `@conf/config/eslint` (`base`, `react`, `tailwind`)       | [docs/eslint.md](docs/eslint.md)         |
| Custom ESLint rules       | `@conf/config/eslint-plugin` (namespace `conf/`)          | [docs/rules](docs/rules)                 |
| oxlint presets            | `@conf/config/oxlint` (`base`, `react`, `tailwind`)       | [docs/oxlint.md](docs/oxlint.md)         |
| TypeScript presets        | `@conf/config/tsconfig/{base,react,node}.json`            | [docs/typescript.md](docs/typescript.md) |
| Prettier config           | `@conf/config/prettier`, `@conf/config/prettier/tailwind` | [docs/prettier.md](docs/prettier.md)     |
| knip config               | `@conf/config/knip`                                       | [docs/analysis.md](docs/analysis.md)     |
| dependency-cruiser config | `@conf/config/dependency-cruiser`                         | [docs/analysis.md](docs/analysis.md)     |

There is no build step: the package ships plain ESM and JSON, so it works the same from a registry, a git URL or a local path.

## The style in brief

- **TypeScript**: strict type-checked typescript-eslint, exported functions typed, interfaces for object shapes, no `as` except `as const`, no strings or numbers as conditions, boolean names that read as questions (`isOpen`).
- **React**: `import * as React from "react"` first, props destructured from `interface Props`, one exported component per file (compound components allowed), the hooks and React Compiler rules.
- **Modules**: named exports, kebab-case files, no barrels, no `../` (use `@/`), grouped imports.
- **Readability**: blank lines before `return` and around blocks, sentence-case comments, `TODO(owner)`.
- **Formatting**: Prettier defaults at 100 columns, with Tailwind class sorting.

Every rule is an error; there are no warnings. Each decision, with examples, is in **[docs/style.md](docs/style.md)**.

## Quick start

```sh
pnpm add -D @conf/config eslint prettier \
  @typescript/native@npm:typescript@^7.0.2 typescript@npm:@typescript/typescript6@^6.0.2
```

`tsc` is TypeScript 7; the name `typescript` points at 6.0, which ESLint and the other tools still need. See [TypeScript 7 and 6 side by side](docs/typescript.md#typescript-7-and-6-side-by-side).

```js
// eslint.config.js
import { base, react } from "@conf/config/eslint";
import { defineConfig } from "eslint/config";

export default defineConfig(base, react);
```

```js
// prettier.config.js
export { default } from "@conf/config/prettier";
```

```jsonc
// tsconfig.json
{
  "extends": "@conf/config/tsconfig/react.json",
  "compilerOptions": { "paths": { "@/*": ["./src/*"] } },
  "include": ["src"],
}
```

Then, optionally: the `tailwind` layers, [oxlint](docs/oxlint.md) for speed, and [knip and dependency-cruiser](docs/analysis.md) for whole-project checks. The full guide, including install options, overrides, monorepos and troubleshooting, is in **[docs/integration.md](docs/integration.md)**.

## Requirements

| Tool               | Version      | Note                                                 |
| ------------------ | ------------ | ---------------------------------------------------- |
| Node               | `>=22.18`    | Type stripping, for `oxlint.config.ts`               |
| ESLint             | `^10`        | Flat config only                                     |
| TypeScript         | `>=5.9 <6.1` | As `typescript`; TypeScript 7 alongside it for `tsc` |
| Prettier           | `^3.6`       |                                                      |
| oxlint             | `^1.97`      | Plus `oxlint-tsgolint` for type-aware rules          |
| tailwindcss        | `^4.1.17`    | Only with the Tailwind configs                       |
| knip               | `^6`         |                                                      |
| dependency-cruiser | `^18`        |                                                      |

All tools are optional peers: install only the ones whose config you use. The ESLint and Prettier plugins the configs use are regular dependencies of this package, so projects never install them.

## Custom rules

| Rule                                                                  | Config  | Fixable |
| --------------------------------------------------------------------- | ------- | ------- |
| [`conf/destructure-props`](docs/rules/destructure-props.md)           | `react` |         |
| [`conf/filename-case`](docs/rules/filename-case.md)                   | `base`  |         |
| [`conf/jsx-boolean-shorthand`](docs/rules/jsx-boolean-shorthand.md)   | `react` | Yes     |
| [`conf/no-parent-imports`](docs/rules/no-parent-imports.md)           | `base`  |         |
| [`conf/no-re-exports`](docs/rules/no-re-exports.md)                   | `base`  |         |
| [`conf/one-component-per-file`](docs/rules/one-component-per-file.md) | `react` |         |
| [`conf/props-type-name`](docs/rules/props-type-name.md)               | `react` |         |
| [`conf/react-import-first`](docs/rules/react-import-first.md)         | `react` | Yes     |
| [`conf/react-namespace-import`](docs/rules/react-namespace-import.md) | `react` | Yes     |
| [`conf/todo-format`](docs/rules/todo-format.md)                       | `base`  |         |

## Repository layout

```
src/
  eslint/                 ESLint configs: @conf/config/eslint
    configs/base.js         strict baseline (JS + type-checked TS)
    configs/react.js        React layer
    configs/tailwind.js     Tailwind layer
    configs/oxlint.js       hybrid-mode layer: oxlint(config)
    globs.js                shared file globs and ignores
  eslint-plugin/          custom rules: @conf/config/eslint-plugin
    rules/                  one file per rule
    utils/                  helpers shared by rules
  oxlint/                 oxlint presets: @conf/config/oxlint
    {base,react,tailwind}.json  generated from the ESLint configs
    equivalents.js          ESLint rules oxlint replaces with native ones
  prettier/               @conf/config/prettier and /prettier/tailwind
  knip/                   @conf/config/knip
  dependency-cruiser/     @conf/config/dependency-cruiser
tsconfig/                 base.json, react.json, node.json
scripts/
  generate-oxlint.js      pnpm generate:oxlint
tests/
  rules/                  unit tests per rule (ESLint RuleTester)
  integration.test.js     runs every tool against the fixtures
  fixtures/
    react-app/              a consumer project, installed as a workspace package
    prettier/               input.tsx -> expected.tsx
docs/                     guides and one page per custom rule
```

## Development

```sh
pnpm install
pnpm check     # lint, format:check, typecheck, knip, depcruise, test
```

See [docs/development.md](docs/development.md) for how to add a rule, a config layer or a fixture.
