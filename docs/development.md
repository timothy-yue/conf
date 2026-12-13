# Development

How this repo is put together and how to extend it.

## Setup

```sh
pnpm install
pnpm check
```

| Script                 | Does                                                                     |
| ---------------------- | ------------------------------------------------------------------------ |
| `pnpm lint`            | Lints this repo with its own config, in hybrid mode: oxlint, then ESLint |
| `pnpm format`          | Formats with its own Prettier config                                     |
| `pnpm format:check`    | Verifies formatting                                                      |
| `pnpm typecheck`       | Type-checks the JS sources through JSDoc (`checkJs`)                     |
| `pnpm knip`            | Unused files, exports and dependencies                                   |
| `pnpm depcruise`       | Import graph rules over `src`, `scripts` and `tests`                     |
| `pnpm test`            | Rule unit tests and fixture integration tests                            |
| `pnpm generate:oxlint` | Regenerates the oxlint presets in `src/oxlint/` from the ESLint configs  |
| `pnpm check`           | Everything above except `format` and `generate:oxlint`                   |

## Principles

- **No build step.** Sources are plain ESM JavaScript with JSDoc types, plus small hand-written `.d.ts` files for the public entry points. What is in the repo is what consumers run, so git and path installs work.
- **The repo uses its own configs.** `eslint.config.js`, `oxlint.config.ts`, `prettier.config.js`, `knip.config.js`, `.dependency-cruiser.js` and `tsconfig.json` at the root import from `src/` and `tsconfig/`. A rule that is unpleasant to live with shows up here first.
- **One source of truth for lint rules.** The ESLint configs are the definition; the oxlint presets are generated from them and committed. Never edit `src/oxlint/*.json` by hand.
- **Tools are peers.** `eslint`, `oxlint`, `oxlint-tsgolint`, `typescript`, `prettier`, `tailwindcss`, `knip` and `dependency-cruiser` are optional peer dependencies. Plugins and presets that the configs import are regular dependencies, so consumers never install them by hand.

## How it is tested

Two layers, both run by `pnpm test` on Node's built-in test runner.

**Rule unit tests** in `tests/rules/` use ESLint's `RuleTester`, run once with the default parser and once with the TypeScript parser.

**Integration tests** in `tests/integration.test.js` run the real tools against fixture projects:

- `tests/fixtures/react-app` is a pnpm workspace package that depends on `@conf/config` as `workspace:*`. It gets a real `node_modules/@conf/config` link and imports the configs by package name, through `exports`, exactly as an external project does. It uses every config: ESLint (`base`, `react`, `tailwind`, and `oxlint()` in `eslint.hybrid.config.js`), oxlint, the React tsconfig, the Tailwind Prettier config, knip and dependency-cruiser.
  - `src/valid/` must lint clean under ESLint and oxlint and be correctly formatted.
  - `src/invalid/` type-checks, but each file must produce a known list of ESLint errors (the `INVALID` table in the test). oxlint must report the same rules, except the ESLint-only ones; hybrid ESLint must report only those.
  - `src/typecheck/strictness.ts` proves each strict compiler option is on.
  - `src/architecture/` holds exactly one import cycle, one cross-feature import and one unused file, which dependency-cruiser and knip must report and nothing else.
- `tests/fixtures/prettier` is an unformatted input and its expected output.
- The oxlint presets are regenerated into a temporary directory and compared with the committed ones.
- Every entry in `exports` must resolve from the consumer fixture.

The root ESLint and oxlint configs ignore `tests/fixtures/`, since fixtures contain errors on purpose and are linted by the tests with their own config. `pnpm lint` passes `--disable-nested-config` so oxlint does not pick up the fixture's own `oxlint.config.ts`, and knip and dependency-cruiser exclude the fixtures too.

## Adding a custom rule

1. Create `src/eslint-plugin/rules/<rule-name>.js`, default-exporting a rule object typed as `Rule.RuleModule`. Use `messageId`s, and write a fixer when the fix is unambiguous. Shared helpers go in `src/eslint-plugin/utils/`. Use only APIs that oxlint's JS plugin support also provides (`context.sourceCode`, scope analysis, `context.physicalFilename`), so the rule runs under both tools.
2. Register it in `src/eslint-plugin/index.js`.
3. Enable it in the config it belongs to under `src/eslint/configs/`, then run `pnpm generate:oxlint`.
4. Add `tests/rules/<rule-name>.test.js`. Cover the valid cases, the invalid cases with their fixed output, and awkward input: comments, directives, missing trailing newline, CRLF.
5. Add a valid and an invalid file to `tests/fixtures/react-app/src/` and add the invalid file's expected errors to the `INVALID` table in `tests/integration.test.js`.
6. Document it in `docs/rules/<rule-name>.md`, list it in `docs/eslint.md` and the README's rule table, and describe the decision in `docs/style.md`.

[`react-import-first`](../src/eslint-plugin/rules/react-import-first.js) is a small reference for all six steps; [`react-namespace-import`](../src/eslint-plugin/rules/react-namespace-import.js) shows a fixer built on scope analysis.

## Changing an ESLint config

Any edit under `src/eslint/configs/` (a rule added, removed or retuned) needs `pnpm generate:oxlint` afterwards, or the presets test fails. If the rule has a native oxlint equivalent under another name, add the pair to [`src/oxlint/equivalents.js`](../src/oxlint/equivalents.js) so the generator swaps it in and hybrid mode switches the ESLint rule off. If oxlint cannot run the rule at all, the generator leaves it out and hybrid mode leaves it to ESLint. Record it in [oxlint.md](oxlint.md#what-only-eslint-runs), and if a fixture file triggers it, add it to `ESLINT_ONLY` in `tests/integration.test.js`.

In this repo's own code and the fixtures, follow the hybrid-mode directive convention: `oxlint-disable` for rules oxlint runs, `eslint-disable` for ESLint-only rules.

## Adding a config layer

For a new ESLint layer (say `node` or `test`):

1. Create `src/eslint/configs/<name>.js` exporting a `defineConfig(...)` array. Give each object a `name` starting with `@conf/config/`, which is what the ESLint config inspector displays.
2. Export it from `src/eslint/index.js` and declare it in `src/eslint/index.d.ts`.
3. Add it to `generateAll` in `scripts/generate-oxlint.js`, export the generated preset from `src/oxlint/index.js` and `index.d.ts`, and run `pnpm generate:oxlint`. Any new ESLint plugin it uses needs an entry in `JS_PLUGIN_ALIASES` in the generator, so its rules keep their names under oxlint.
4. Use it from the fixture's `eslint.config.js` and `oxlint.config.ts`, and assert on the result.
5. Document it in `docs/eslint.md` and `docs/oxlint.md`.

For a new tsconfig preset, add `tsconfig/<name>.json` extending `base.json`, add it to `exports` in `package.json`, and document it in `docs/typescript.md`. The `package` test checks that every `exports` entry resolves from a consumer.

## Adding a fixture project

Create `tests/fixtures/<name>/` with its own `package.json` that depends on `"@conf/config": "workspace:*"`, then run `pnpm install`. The workspace glob `tests/fixtures/*` picks it up. A second fixture is worth it when a setup differs in kind, such as a Node service on `node.json` or a monorepo layout.

## Changing a rule or option

Any change that makes a config stricter can break a consumer's CI, so treat it as a breaking change in the version number. Loosening is a minor change.

## Releasing

Not set up yet. The package has no build step, so a release is a version bump, a tag, and either `pnpm publish` or consumers pointing at the git tag.
