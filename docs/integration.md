# Integrating with a project

Everything a consuming project needs, start to finish. Each tool is independent: adopt one, several or all of them.

- [1. Install](#1-install)
- [2. ESLint](#2-eslint)
- [3. TypeScript](#3-typescript)
- [4. Prettier](#4-prettier)
- [5. oxlint](#5-oxlint)
- [6. knip and dependency-cruiser](#6-knip-and-dependency-cruiser)
- [7. Scripts and CI](#7-scripts-and-ci)
- [Monorepos](#monorepos)
- [Adopting in an existing codebase](#adopting-in-an-existing-codebase)
- [Troubleshooting](#troubleshooting)

A complete, working example of all of this lives in [`tests/fixtures/react-app`](../tests/fixtures/react-app). This repo's test suite runs every tool against it, so it never goes stale.

## 1. Install

The project must be ESM-aware for its config files: either `"type": "module"` in `package.json`, or `.mjs` file names. Node 22.18 or later is required.

Install the config along with the tools you use. They are optional peer dependencies, so the project controls their versions:

```sh
pnpm add -D @conf/config eslint prettier \
  @typescript/native@npm:typescript@^7.0.2 typescript@npm:@typescript/typescript6@^6.0.2

# Optional
pnpm add -D tailwindcss                  # with the Tailwind configs
pnpm add -D oxlint oxlint-tsgolint       # oxlint, with type-aware rules
pnpm add -D knip dependency-cruiser      # whole-project analysis
```

TypeScript is installed twice, as the TypeScript team recommends for 7.0: `@typescript/native` is TypeScript 7 and provides the fast `tsc`, and `typescript` is an alias for 6.0, whose API typescript-eslint, knip and dependency-cruiser load. Never install plain `typescript`: it resolves to 7.0, and ESLint fails to start. Details: [typescript.md](typescript.md#typescript-7-and-6-side-by-side).

ESLint and Prettier plugins (typescript-eslint, perfectionist, react-hooks, the Tailwind plugins and the rest) are regular dependencies of `@conf/config`. The project does not install them.

Where `@conf/config` comes from depends on how you distribute it:

| Source     | Command                                    | Use when                                             |
| ---------- | ------------------------------------------ | ---------------------------------------------------- |
| Registry   | `pnpm add -D @conf/config`                 | Published to npm or a private registry               |
| Git        | `pnpm add -D github:<owner>/<repo>#v0.1.0` | Not published; pin a tag or commit                   |
| Local path | `pnpm add -D link:../config`               | Trying out unreleased changes against a real project |

No build step is involved, so a git install works without a `prepare` script. With `link:`, run `pnpm install` in this repo first, since the linked package resolves its own dependencies from here.

## 2. ESLint

Create `eslint.config.js` at the project root:

```js
import { base, react, tailwind } from "@conf/config/eslint";
import { defineConfig } from "eslint/config";

export default defineConfig(base, react, tailwind, {
  name: "project/tailwind",
  settings: {
    "better-tailwindcss": { entryPoint: "src/styles.css" },
  },
});
```

Leave out `react` for a project without React, and `tailwind` and its settings for a project without Tailwind.

`base` turns on type-aware linting for TypeScript files. Type information comes from the nearest `tsconfig.json` to each file, so **every linted `.ts`/`.tsx` file must be covered by a tsconfig's `include`**. See [Troubleshooting](#troubleshooting) if it is not.

Two rules expect project setup:

- [`conf/no-parent-imports`](rules/no-parent-imports.md) bans `../`, so the project needs the `@/` alias, in `tsconfig.json` (below) and in its bundler.
- Named exports are required except in files a framework loads by their default export. Next.js, Storybook and `*.config.*` files are covered (`DEFAULT_EXPORT_FILES`); [add an override](#overriding) for other frameworks.

### Overriding

Add objects after the shared configs. Later entries win.

```js
import { base, react, TS_FILES } from "@conf/config/eslint";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig(
  globalIgnores(["src/generated/**"]),
  base,
  react,
  {
    name: "project/overrides",
    rules: {
      "no-console": "off",
    },
  },
  {
    // Remix route modules export a default component.
    name: "project/default-exports",
    files: ["app/routes/**", "app/root.tsx"],
    rules: { "no-restricted-exports": "off" },
  },
  {
    name: "project/tests",
    files: ["**/*.test.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
);
```

If a rule keeps getting overridden the same way in several projects, change it here instead.

What is in each config: [eslint.md](eslint.md). Custom rules: [rules/](rules). The style they add up to: [style.md](style.md).

## 3. TypeScript

Create `tsconfig.json` and extend the preset that matches the environment:

```jsonc
{
  "extends": "@conf/config/tsconfig/react.json",
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] },
  },
  "include": ["src"],
}
```

| Preset       | For                                                             |
| ------------ | --------------------------------------------------------------- |
| `base.json`  | Bundled code with no DOM and no JSX (shared libraries, workers) |
| `react.json` | React apps: adds DOM libs and the automatic JSX runtime         |
| `node.json`  | Code Node runs directly: `nodenext` modules and resolution      |

The presets set **compiler options only**. Paths in a tsconfig resolve relative to the file that declares them, so `include`, `exclude`, `paths`, `outDir` and `rootDir` belong in the project's own file.

Common additions:

```jsonc
{
  "extends": "@conf/config/tsconfig/react.json",
  "compilerOptions": {
    "types": ["vite/client"], // ambient types the project needs
    "paths": { "@/*": ["./src/*"] }, // the import alias
    "allowImportingTsExtensions": true, // only to import oxlint.config.ts from eslint.config.js
  },
  "include": ["src", "*.config.ts", "*.config.js"],
}
```

Since TypeScript 6, `types` defaults to `[]`: ambient packages from `@types` are not loaded unless listed. For Node code, add `@types/node` and `"types": ["node"]`.

The presets set `noEmit`: they are for type-checking, with a bundler producing the output. A project that emits with `tsc` overrides `noEmit` and sets `outDir` itself.

What each option does and why: [typescript.md](typescript.md).

## 4. Prettier

Create `prettier.config.js`:

```js
export { default } from "@conf/config/prettier";
```

Or, with nothing to override, a single line in `package.json` instead of a file:

```json
{ "prettier": "@conf/config/prettier" }
```

With Tailwind, use the Tailwind entry point, which adds class sorting, and point it at the entry stylesheet:

```js
import shared from "@conf/config/prettier/tailwind";

/** @type {import("prettier").Config} */
export default {
  ...shared,
  tailwindStylesheet: "./src/styles.css",
};
```

Add a `.prettierignore` for generated files. Prettier already skips `node_modules` and anything in `.gitignore`.

ESLint and Prettier do not overlap: the only layout rules in the ESLint configs are blank lines between statements and comment spacing, which Prettier does not touch. `eslint-config-prettier` is not needed. Details: [prettier.md](prettier.md).

## 5. oxlint

Optional, for speed. Create `oxlint.config.ts` (it must be `.ts`):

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
    "better-tailwindcss": { entryPoint: "src/styles.css" },
  },
});
```

Then either run oxlint alone, or run both in hybrid mode, where oxlint runs every rule it can and ESLint only the rest. For hybrid mode, add `oxlint(oxlintConfig)` last in `eslint.config.js`:

```js
import { base, oxlint, react, tailwind } from "@conf/config/eslint";
import { defineConfig } from "eslint/config";

import oxlintConfig from "./oxlint.config.ts";

export default defineConfig(base, react, tailwind, oxlint(oxlintConfig));
```

In hybrid mode, use `oxlint-disable` comments for rules oxlint runs and `eslint-disable` for the few ESLint-only rules. Everything about this, including which rules only ESLint runs: [oxlint.md](oxlint.md).

## 6. knip and dependency-cruiser

Optional, for whole-project checks: unused files, exports and dependencies (knip), and import cycles, feature boundaries and dependency hygiene (dependency-cruiser).

```js
// knip.config.js
import shared from "@conf/config/knip";

/** @type {import("knip").KnipConfig} */
export default { ...shared };
```

```js
// .dependency-cruiser.js
import shared from "@conf/config/dependency-cruiser";

/** @type {import("dependency-cruiser").IConfiguration} */
export default { ...shared };
```

Spread the dependency-cruiser preset; its `extends` cannot resolve a package export. Details: [analysis.md](analysis.md).

## 7. Scripts and CI

```json
{
  "scripts": {
    "lint": "oxlint && eslint .",
    "lint:fix": "oxlint --fix && eslint . --fix",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "typecheck": "tsc --noEmit",
    "knip": "knip",
    "depcruise": "depcruise src"
  }
}
```

Drop `oxlint &&` without oxlint. In CI, run `lint`, `format:check`, `typecheck`, `knip` and `depcruise`. Editors need no setup beyond their ESLint, Prettier and (optionally) oxc extensions, which pick up the config files on their own.

## Monorepos

Install `@conf/config` once at the workspace root and keep one root `eslint.config.js`, `oxlint.config.ts` and `prettier.config.js`. The tools apply the root config to every package.

Each package keeps its own `tsconfig.json` extending the preset it needs. ESLint finds the nearest tsconfig per file, so a React app and a Node service can sit side by side:

```
apps/web/tsconfig.json     -> extends @conf/config/tsconfig/react.json
apps/api/tsconfig.json     -> extends @conf/config/tsconfig/node.json
packages/ui/tsconfig.json  -> extends @conf/config/tsconfig/react.json
```

To keep the React rules out of non-React packages, scope them:

```js
export default defineConfig(base, {
  files: ["apps/web/**", "packages/ui/**"],
  extends: [react],
});
```

In oxlint, do the same with an override, or with a nested `oxlint.config.ts` in the package (without `typeAware`, which only the root config may set).

knip supports workspaces directly (`workspaces` in `knip.config.js`). Run dependency-cruiser per package, or from the root with each package's source folder.

## Adopting in an existing codebase

The configs are strict, and some rules change file names and exports. Adopt in stages:

1. Prettier, in one formatting commit.
2. The tsconfig preset, with the noisiest options (`exactOptionalPropertyTypes`, `noPropertyAccessFromIndexSignature`) turned off in the project's own `compilerOptions`.
3. ESLint with `--fix`, which handles import order, the React import, blank lines, JSX braces and boolean shorthand. Then the rest, with temporary rule overrides for what cannot be fixed yet. `conf/filename-case` usually needs a dedicated rename commit.
4. knip and dependency-cruiser.

Remove the overrides as the code catches up.

## Troubleshooting

**`Parsing error: <file> was not found by the project service`**
A TypeScript file is being linted but no tsconfig includes it, typically a root-level `vite.config.ts` or a script. Add it to `include` in `tsconfig.json`. For a stray file that should not join the project, allow it through the default project instead:

```js
{
  languageOptions: {
    parserOptions: {
      projectService: { allowDefaultProject: ["*.config.ts"] },
    },
  },
}
```

**ESLint picks up the wrong tsconfig, or none, when run from another directory**
Pin the root explicitly:

```js
{
  languageOptions: {
    parserOptions: {
      tsconfigRootDir: import.meta.dirname,
    },
  },
}
```

**`Cannot find module '@conf/config/eslint'` or `ERR_REQUIRE_ESM`**
The config file is being loaded as CommonJS. Set `"type": "module"` in `package.json` or rename the file to `.mjs`.

**`File '@conf/config/tsconfig/react.json' not found`**
The package is not installed in a `node_modules` that the project can see, or TypeScript is older than 5.9.

**`Cannot find name 'process'` or a missing `node:` module type**
TypeScript 6 no longer loads every `@types` package by default. Add `"types": ["node"]` (with `@types/node` installed).

**`typescript-eslint does not support TS 7.0`**
The name `typescript` resolves to TypeScript 7. Point it at 6.0 with `pnpm add -D typescript@npm:@typescript/typescript6@^6.0.2`, and install 7 as `@typescript/native` ([details](typescript.md#typescript-7-and-6-side-by-side)).

**`unmet peer @typescript/native@"npm:typescript@>=7.1.0-beta …"`**
Harmless. It belongs to typescript-eslint's experimental tsgo backend, which stays off unless you enable it.

**`Option 'baseUrl' has been removed` (or `moduleResolution: node10`, `target: es5`)**
TypeScript 7 dropped these. Write `paths` relative to the tsconfig, and use `bundler` or `nodenext` resolution.

**oxlint ignores the config**
oxlint looks for `oxlint.config.ts` and `.oxlintrc.json`. A file named `oxlint.config.js` is not picked up.

**`eslint --fix` deleted an `eslint-disable` comment**
In hybrid mode, ESLint has the rules oxlint runs switched off, so a directive for one of them looks unused. Use `oxlint-disable` for those rules. See [oxlint.md](oxlint.md#disable-directives).

**`conf/no-parent-imports` reports an import, but `@/` does not resolve**
Add `"paths": { "@/*": ["./src/*"] }` to `tsconfig.json`, and the same alias to the bundler (Vite: `resolve.alias` or `vite-tsconfig-paths`; Next.js reads `paths` itself).

**Tailwind classes are not sorted, or `no-conflicting-classes` misses classes**
The Prettier plugin needs `tailwindStylesheet` and the ESLint plugin needs `settings["better-tailwindcss"].entryPoint`, both pointing at the CSS file that does `@import "tailwindcss"`.
