# TypeScript

Three presets, each a `tsconfig.json` to `extends`. Setup is covered in [integration.md](integration.md#3-typescript).

| Preset                                 | Extends | Adds                                                 |
| -------------------------------------- | ------- | ---------------------------------------------------- |
| [`base.json`](../tsconfig/base.json)   |         | Everything below                                     |
| [`react.json`](../tsconfig/react.json) | `base`  | `lib: [ES2024, DOM, DOM.Iterable]`, `jsx: react-jsx` |
| [`node.json`](../tsconfig/node.json)   | `base`  | `module` and `moduleResolution`: `nodenext`          |

The presets contain compiler options only. `include`, `exclude`, `paths` and output directories resolve relative to the file that declares them, so they belong in each project.

## TypeScript 7 and 6 side by side

TypeScript 7 is the native compiler: a much faster `tsc`. TypeScript 7.0 has no programmatic API yet, though. typescript-eslint, knip and dependency-cruiser all `import "typescript"`, and they need 6.0's API. Following the [TypeScript team's recommendation](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0), install both, with the name `typescript` pointing at 6.0:

```sh
pnpm add -D @typescript/native@npm:typescript@^7.0.2 typescript@npm:@typescript/typescript6@^6.0.2
```

```json
{
  "devDependencies": {
    "@typescript/native": "npm:typescript@^7.0.2",
    "typescript": "npm:@typescript/typescript6@^6.0.2"
  }
}
```

| What runs                                         | Which TypeScript                                    |
| ------------------------------------------------- | --------------------------------------------------- |
| `tsc` (the `typecheck` script)                    | 7.0, from `@typescript/native`                      |
| `tsc6`                                            | 6.0, from `@typescript/typescript6`                 |
| typescript-eslint, knip, dependency-cruiser       | 6.0, imported as `typescript`                       |
| oxlint type-aware rules (`oxlint-tsgolint`)       | Its own built-in TypeScript 7 engine; needs neither |
| `@conf/config`'s `typescript` peer (`>=5.9 <6.1`) | Met by the 6.0 alias                                |

Don't install plain `typescript`. It now resolves to 7.0, which typescript-eslint refuses to load (`typescript-eslint does not support TS 7.0`), so ESLint fails to start. To stay on 6.0 only, pin it instead: `pnpm add -D typescript@~6.0`.

pnpm may warn about an unmet optional peer, `@typescript/native` wanting `>=7.1.0-beta`, from `@typescript-eslint/typescript-estree`. It is safe to ignore. That peer is only used by typescript-eslint's experimental tsgo backend, which is off unless `parserOptions.projectService.EXPERIMENTAL_backend` is set to `"tsgo"` and needs TypeScript 7.1.

The presets work unchanged on both versions, and the integration tests type-check the fixture with each. They avoid everything TypeScript 7 removed. Projects must avoid it too: no `baseUrl` (write `paths` relative to the tsconfig instead), no `moduleResolution: "node"`/`"node10"`/`"classic"`, no `target: "es5"`, and no `esModuleInterop: false`.

## The model

The presets assume the modern split of responsibilities: **TypeScript checks types, something else produces JavaScript** (Vite, esbuild, swc, Next.js, or Node's own type stripping). That is why `noEmit` is on, and why the options below insist that every file can be transpiled alone, without type information.

## `base.json`

### Language and modules

| Option                         | Value      | Effect                                                                                       |
| ------------------------------ | ---------- | -------------------------------------------------------------------------------------------- |
| `target`, `lib`                | `ES2024`   | Modern syntax and built-ins. No DOM: the environment is chosen by the preset or the project. |
| `module`                       | `preserve` | Imports and exports are left exactly as written for the bundler.                             |
| `moduleResolution`             | `bundler`  | Resolves like a bundler: `exports` maps, no mandatory file extensions.                       |
| `moduleDetection`              | `force`    | Every file is a module, so two scripts cannot collide on a global name.                      |
| `resolveJsonModule`            | `true`     | JSON imports are typed.                                                                      |
| `noUncheckedSideEffectImports` | `true`     | `import "./missing.css"` is an error instead of being silently ignored.                      |

Since TypeScript 6, `types` defaults to `[]`, and the presets leave it there: no ambient `@types` package is loaded unless the project lists it. A project adds what it needs, such as `"types": ["node"]` with `@types/node`, or `"types": ["vite/client"]`.

### Single-file transpilation

| Option                 | Effect                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `verbatimModuleSyntax` | Imports are emitted as written. Anything that is only a type must say `import type`.                          |
| `isolatedModules`      | Rejects code that cannot be compiled one file at a time.                                                      |
| `erasableSyntaxOnly`   | Rejects TypeScript syntax that generates runtime code: `enum`, `namespace`, constructor parameter properties. |

In place of an `enum`, use a union of string literals or an `as const` object.

`verbatimModuleSyntax` is why the ESLint config requires `import type` for type-only imports, as a separate statement ([`consistent-type-imports`](eslint.md#typescript-files)).

### Strictness

| Option                                      | What it catches                                                                                               |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `strict`                                    | The standard strict family: `strictNullChecks`, `noImplicitAny` and the rest.                                 |
| `noUncheckedIndexedAccess`                  | `array[i]` and `record[key]` are `T \| undefined`, because they can be.                                       |
| `exactOptionalPropertyTypes`                | `{ a?: string }` does not accept `{ a: undefined }`. Absent and undefined differ.                             |
| `noPropertyAccessFromIndexSignature`        | Keys from an index signature need `obj["key"]`, marking them as unchecked.                                    |
| `noImplicitOverride`                        | Overriding a base-class member requires the `override` keyword.                                               |
| `noImplicitReturns`                         | Every code path returns.                                                                                      |
| `noFallthroughCasesInSwitch`                | No accidental `case` fallthrough.                                                                             |
| `noUnusedLocals`, `noUnusedParameters`      | Dead bindings are errors. A parameter or destructured name prefixed with `_` is exempt; a plain local is not. |
| `allowUnreachableCode`, `allowUnusedLabels` | Set to `false`: errors instead of editor hints.                                                               |
| `forceConsistentCasingInFileNames`          | Import casing must match the file, so macOS and Linux agree.                                                  |

### Output

| Option         | Value  | Effect                                                                                            |
| -------------- | ------ | ------------------------------------------------------------------------------------------------- |
| `noEmit`       | `true` | Type-check only.                                                                                  |
| `skipLibCheck` | `true` | Does not re-check `.d.ts` files from dependencies. Faster, and their errors are not yours to fix. |

## Importing `.ts` files directly

Code that Node runs through type stripping (scripts, or an `eslint.config.js` that imports `oxlint.config.ts`) imports `.ts` files by their real extension. That needs `"allowImportingTsExtensions": true`, which TypeScript allows because the presets set `noEmit`.

## Loosening an option

Override it in the project's `compilerOptions`. The two that most often need this while migrating existing code are `exactOptionalPropertyTypes` and `noPropertyAccessFromIndexSignature`.

```jsonc
{
  "extends": "@conf/config/tsconfig/react.json",
  "compilerOptions": {
    "exactOptionalPropertyTypes": false,
  },
  "include": ["src"],
}
```

## Emitting with `tsc`

For a library built by `tsc` itself, extend `node.json` and turn emit back on:

```jsonc
{
  "extends": "@conf/config/tsconfig/node.json",
  "compilerOptions": {
    "noEmit": false,
    "outDir": "dist",
    "rootDir": "src",
    "declaration": true,
    "sourceMap": true,
  },
  "include": ["src"],
}
```

## How the presets are tested

[`tests/fixtures/react-app/src/typecheck/strictness.ts`](../tests/fixtures/react-app/src/typecheck/strictness.ts) holds one `@ts-expect-error` per strict option. If a preset loses an option, the directive goes unused and `tsc` fails, which fails the integration test.
