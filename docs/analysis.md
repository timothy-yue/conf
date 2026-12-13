# Static analysis

Two tools look at the project as a whole rather than file by file:

| Tool                                                                 | Finds                                                                 | Entry point                       |
| -------------------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------- |
| [knip](https://knip.dev)                                             | Unused files, exports, types and dependencies; missing dependencies   | `@conf/config/knip`               |
| [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) | The shape of the import graph: cycles, boundaries, dependency hygiene | `@conf/config/dependency-cruiser` |

They do not overlap: knip owns "is it used?", dependency-cruiser owns "may this import that?".

## knip

```sh
pnpm add -D knip
```

```js
// knip.config.js
import shared from "@conf/config/knip";

/** @type {import("knip").KnipConfig} */
export default {
  ...shared,
  entry: ["src/main.tsx"],
};
```

Source: [`src/knip/index.js`](../src/knip/index.js)

| Setting                                        | Why                                                                                               |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `treatConfigHintsAsErrors: true`               | A stale `ignore` entry or a redundant `entry` is an error, so the config cannot rot               |
| `ignoreExportsUsedInFile: { interface, type }` | An exported type used only in its own file (a component's `Props`) is part of the file's contract |

knip finds most entry files on its own through its framework plugins (Vite, Next.js, Vitest, Storybook and many more). Add `entry` only for what it cannot see, and `project` if the source is not under `src`. Files referenced only from tool settings, such as a Tailwind stylesheet named in `eslint.config.js`, also go in `entry`.

Since barrels are banned ([`conf/no-re-exports`](rules/no-re-exports.md)), every export is imported from the file that declares it, which keeps knip's unused-export report exact.

## dependency-cruiser

```sh
pnpm add -D dependency-cruiser
```

```js
// .dependency-cruiser.js
import shared from "@conf/config/dependency-cruiser";

/** @type {import("dependency-cruiser").IConfiguration} */
export default { ...shared };
```

```json
{ "scripts": { "depcruise": "depcruise src" } }
```

Spread the preset rather than using dependency-cruiser's `extends`: `extends` resolves a file path, not a package's `exports`, so `extends: "@conf/config/dependency-cruiser"` fails.

Source: [`src/dependency-cruiser/index.js`](../src/dependency-cruiser/index.js)

### Rules

Every rule is an error.

| Rule                            | Forbids                                                                                                                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no-circular`                   | Import cycles, type-only imports included                                                                                                                                                         |
| `no-cross-feature`              | An import from one `features/<name>/` folder into another. Shared code moves to a shared folder                                                                                                   |
| `not-to-test`                   | Application code importing test files, `__tests__`, `tests`, `__mocks__`                                                                                                                          |
| `not-to-dev-dep`                | Shipped code (`src/`, `app/`, `lib/`, minus tests, stories and `.d.ts`) importing a devDependency at runtime. Type-only imports, `@types/*` and packages that are also peer dependencies are fine |
| `not-to-unresolvable`           | Imports that resolve to nothing                                                                                                                                                                   |
| `no-non-package-json`           | Importing a package that `package.json` does not declare                                                                                                                                          |
| `no-duplicate-dependency-types` | A package in both `dependencies` and `devDependencies`. Peer plus dev is fine, the usual setup for a library                                                                                      |
| `not-to-deprecated`             | Deprecated npm packages                                                                                                                                                                           |
| `no-deprecated-core`            | Deprecated Node core modules: `punycode`, `domain`, `constants`, `sys`, `_linklist`, `_stream_wrap`                                                                                               |

`no-cross-feature` reads the folder layout:

```
src/features/cart/owner.ts  → src/features/auth/session.ts   ✗
src/features/cart/owner.ts  → src/features/cart/total.ts     ✓
src/features/cart/owner.ts  → src/lib/session.ts             ✓
```

Unused files (dependency-cruiser's usual `no-orphans`) are left to knip.

### Options

| Option                   | Value                                     | Why                                                  |
| ------------------------ | ----------------------------------------- | ---------------------------------------------------- |
| `doNotFollow`            | `node_modules`                            | The project's own graph only                         |
| `tsPreCompilationDeps`   | `true`                                    | Type-only imports are edges: a type cycle is a cycle |
| `tsConfig`               | `tsconfig.json`                           | Resolves the `@/` alias and other `paths`            |
| `enhancedResolveOptions` | `exports` field, ESM and types conditions | Resolves packages the way TypeScript and bundlers do |
| `skipAnalysisNotInRules` | `true`                                    | Faster: computes only what the rules use             |

To exclude generated code, extend `options`:

```js
export default {
  ...shared,
  options: { ...shared.options, exclude: { path: "^src/generated/" } },
};
```

## How it is tested

The [`react-app` fixture](../tests/fixtures/react-app) contains one unused file (`src/architecture/unused.ts`), one import cycle (`cycle-a.ts` ↔ `cycle-b.ts`) and one cross-feature import (`features/cart/owner.ts` → `features/auth/session.ts`). The integration tests run both tools on it and expect exactly those findings. This repo also runs both on itself in `pnpm check`.
