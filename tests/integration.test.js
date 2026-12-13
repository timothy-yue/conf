import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { promisify } from "node:util";

import { ESLint } from "eslint";
import * as prettier from "prettier";

import { generateAll } from "../scripts/generate-oxlint.js";
import { NATIVE_EQUIVALENTS } from "../src/oxlint/equivalents.js";

const execFileAsync = promisify(execFile);

const fixtures = path.join(import.meta.dirname, "fixtures");
const reactApp = path.join(fixtures, "react-app");
const fromFixture = createRequire(path.join(reactApp, "package.json"));

/**
 * Every rule each invalid fixture must break, in the order ESLint reports
 * them. Each file type-checks; the comment at its top says what it breaks.
 *
 * @type {Record<string, string[]>}
 */
const INVALID = {
  "BadName.ts": ["conf/filename-case"],
  "function-style.ts": ["func-style", "func-style", "prefer-arrow-callback"],
  "hooks.tsx": [
    "react-hooks/purity",
    "react-hooks/set-state-in-effect",
    "react-hooks/exhaustive-deps",
  ],
  "imports.ts": ["perfectionist/sort-imports", "perfectionist/sort-imports"],
  "loose.ts": [
    "no-var",
    "@typescript-eslint/no-unsafe-assignment",
    "@typescript-eslint/no-explicit-any",
    "@stylistic/padding-line-between-statements",
    "eqeqeq",
    "curly",
    "@stylistic/padding-line-between-statements",
  ],
  "modules.ts": ["conf/no-parent-imports", "conf/no-re-exports", "no-restricted-exports"],
  "naming.ts": [
    "@typescript-eslint/naming-convention",
    "@typescript-eslint/naming-convention",
    "@typescript-eslint/naming-convention",
    "@typescript-eslint/naming-convention",
    "@typescript-eslint/naming-convention",
  ],
  "react-import-not-first.tsx": ["conf/react-import-first", "perfectionist/sort-imports"],
  "react-style.tsx": [
    "conf/react-namespace-import",
    "conf/destructure-props",
    "conf/props-type-name",
    "@stylistic/jsx-curly-brace-presence",
    "@stylistic/jsx-self-closing-comp",
    "@eslint-react/no-array-index-key",
    "conf/jsx-boolean-shorthand",
    "conf/one-component-per-file",
    "conf/one-component-per-file",
  ],
  "spacing.ts": [
    "@stylistic/spaced-comment",
    "@stylistic/padding-line-between-statements",
    "capitalized-comments",
    "conf/todo-format",
    "@stylistic/padding-line-between-statements",
  ],
  "style.ts": [
    "sort-imports",
    "@typescript-eslint/array-type",
    "operator-assignment",
    "@stylistic/padding-line-between-statements",
    "logical-assignment-operators",
    "@stylistic/padding-line-between-statements",
    "@typescript-eslint/strict-boolean-expressions",
    "@typescript-eslint/prefer-destructuring",
    "prefer-exponentiation-operator",
    "prefer-regex-literals",
    "one-var",
    "@stylistic/padding-line-between-statements",
    "no-multi-assign",
    "@typescript-eslint/consistent-type-assertions",
    "arrow-body-style",
    "no-negated-condition",
    "@stylistic/padding-line-between-statements",
    "@stylistic/padding-line-between-statements",
  ],
  "tailwind.tsx": [
    "better-tailwindcss/no-conflicting-classes",
    "better-tailwindcss/no-conflicting-classes",
    "better-tailwindcss/no-duplicate-classes",
  ],
  "truthiness.ts": [
    "@typescript-eslint/strict-boolean-expressions",
    "@typescript-eslint/strict-boolean-expressions",
    "@typescript-eslint/consistent-type-assertions",
  ],
};

/**
 * Rules ESLint still runs in hybrid mode: oxlint either does not implement
 * them or has them only in its unstable nursery, which `@oxlint/migrate`
 * skips. Keep in step with docs/oxlint.md.
 */
const ESLINT_ONLY = new Set([
  "@typescript-eslint/naming-convention",
  "@typescript-eslint/no-unnecessary-condition",
  "@typescript-eslint/prefer-destructuring",
  "@typescript-eslint/prefer-optional-chain",
  "no-dupe-args",
  "no-octal",
  "no-undef",
  "no-undef-init",
  "no-unreachable-loop",
  "no-useless-assignment",
  "react-hooks/config",
  "react-hooks/gating",
]);

const VALID_FILES = 6;

/**
 * Lints files in the fixture project exactly as `eslint` run from its root
 * would: its own eslint.config.js, resolving `@conf/config` from node_modules.
 *
 * @param {string[]} patterns
 * @param {ESLint.Options} [options]
 */
async function lintFixture(patterns, options) {
  const eslint = new ESLint({ cwd: reactApp, ...options });

  return eslint.lintFiles(patterns);
}

/**
 * @param {ESLint.LintResult[]} results
 * @returns {Map<string, string[]>} file name → rule ids
 */
function ruleIdsByFile(results) {
  return new Map(
    results.map((result) => [
      path.basename(result.filePath),
      result.messages.map((message) => message.ruleId ?? `fatal: ${message.message}`),
    ]),
  );
}

/** @type {Map<string, string>} oxlint native rule → the ESLint rule it replaces */
const REPLACED_BY_NATIVE = new Map(
  Object.entries(NATIVE_EQUIVALENTS).map(([eslintRule, native]) => [native, eslintRule]),
);

/**
 * Maps an oxlint diagnostic code, such as `typescript(no-explicit-any)` or
 * `conf(filename-case)`, to the name of the ESLint rule it stands in for.
 *
 * @param {string} code
 */
function eslintRuleFor(code) {
  const match = /^(?<scope>.+)\((?<rule>.+)\)$/u.exec(code);
  const { scope, rule } = match?.groups ?? {};

  if (scope === undefined || rule === undefined) {
    throw new Error(`unexpected oxlint code ${code}`);
  }

  if (scope === "eslint") {
    return rule;
  }

  if (scope === "typescript") {
    return `@typescript-eslint/${rule}`;
  }

  const replaced = REPLACED_BY_NATIVE.get(`${scope}/${rule}`);

  if (replaced !== undefined) {
    return replaced;
  }

  return scope === "react" ? `react-hooks/${rule}` : `${scope}/${rule}`;
}

/**
 * Runs the fixture's own oxlint (its oxlint.config.ts, type-aware) and
 * returns the ESLint names of the rules it reported, per file.
 *
 * @param {string[]} paths
 * @returns {Promise<Map<string, string[]>>}
 */
async function oxlintFixture(paths) {
  const bin = path.join(path.dirname(fromFixture.resolve("oxlint/package.json")), "bin/oxlint");
  /** @type {string} */
  let stdout;

  try {
    ({ stdout } = await execFileAsync(process.execPath, [bin, "-f", "json", ...paths], {
      cwd: reactApp,
      maxBuffer: 16 * 1024 * 1024,
    }));
  } catch (error) {
    ({ stdout } = /** @type {{ stdout: string }} */ (error));
  }

  /** @type {{ diagnostics: Array<{ code: string, filename: string }> }} */
  const report = JSON.parse(stdout);
  /** @type {Map<string, string[]>} */
  const byFile = new Map();

  for (const diagnostic of report.diagnostics) {
    const file = path.basename(diagnostic.filename);

    byFile.set(file, [...(byFile.get(file) ?? []), eslintRuleFor(diagnostic.code)]);
  }

  return byFile;
}

/**
 * @param {string} name
 * @param {string[]} args
 */
async function runBin(name, args) {
  // Not every package exports its package.json, so find it on disk.
  const pkgJson = path.join(reactApp, "node_modules", name, "package.json");
  /** @type {{ bin: Record<string, string> | string }} */
  const pkg = JSON.parse(await readFile(pkgJson, "utf8"));
  const bin = typeof pkg.bin === "string" ? pkg.bin : Object.values(pkg.bin)[0];

  assert.ok(bin, `${name} has no bin`);

  try {
    const { stdout } = await execFileAsync(
      process.execPath,
      [path.join(path.dirname(pkgJson), bin), ...args],
      { cwd: reactApp, maxBuffer: 16 * 1024 * 1024 },
    );

    return stdout;
  } catch (error) {
    return /** @type {{ stdout: string }} */ (error).stdout;
  }
}

describe("fixture: react-app", () => {
  describe("eslint", () => {
    it("passes valid sources cleanly", async () => {
      const results = await lintFixture(["src/valid"]);

      assert.equal(results.length, VALID_FILES);

      for (const result of results) {
        assert.deepEqual(result.messages, [], `unexpected messages in ${result.filePath}`);
      }
    });

    for (const [file, expected] of Object.entries(INVALID)) {
      it(`reports ${file}`, async () => {
        const results = await lintFixture([`src/invalid/${file}`]);

        assert.deepEqual(ruleIdsByFile(results).get(file), expected);
      });
    }

    it("fixes the React import position", async () => {
      const [result] = await lintFixture(["src/invalid/react-import-not-first.tsx"], {
        fix: true,
      });

      assert.ok(result);
      assert.deepEqual(result.messages, []);
      assert.match(
        result.output ?? "",
        /^import \* as React from "react";\n\nimport \{ Button \} from "@\/valid\/button";\n/u,
      );
    });
  });

  describe("oxlint", () => {
    /** @type {Map<string, string[]>} */
    let oxlintResults;
    /** @type {Map<string, string[]>} */
    let eslintResults;
    /** @type {Map<string, string[]>} */
    let hybridResults;

    before(async () => {
      [oxlintResults, eslintResults, hybridResults] = await Promise.all([
        oxlintFixture(["src/valid", "src/invalid"]),
        lintFixture(["src/valid", "src/invalid"]).then(ruleIdsByFile),
        lintFixture(["src/valid", "src/invalid"], {
          overrideConfigFile: "eslint.hybrid.config.js",
        }).then(ruleIdsByFile),
      ]);
    });

    it("leaves ESLint exactly the ESLint-only rules in hybrid mode", async () => {
      const eslint = new ESLint({ cwd: reactApp, overrideConfigFile: "eslint.hybrid.config.js" });
      /** @type {Set<string>} */
      const enabled = new Set();

      for (const file of ["src/valid/format.ts", "src/valid/button.tsx", "eslint.config.js"]) {
        const config = /** @type {import("eslint").Linter.Config} */ (
          await eslint.calculateConfigForFile(file)
        );

        for (const [rule, entry] of Object.entries(config.rules ?? {})) {
          const severity = Array.isArray(entry) ? entry[0] : entry;

          if (severity !== 0 && severity !== "off") {
            enabled.add(rule);
          }
        }
      }

      assert.deepEqual(enabled, ESLINT_ONLY);
    });

    it("passes valid sources cleanly", () => {
      for (const file of [
        "button.tsx",
        "client-counter.tsx",
        "format.ts",
        "page.tsx",
        "tabs.tsx",
      ]) {
        assert.equal(oxlintResults.get(file), undefined, `unexpected diagnostics in ${file}`);
      }
    });

    for (const file of Object.keys(INVALID)) {
      it(`reports ${file} like ESLint, except for ESLint-only rules`, () => {
        const expected = new Set(eslintResults.get(file));
        const fromOxlint = new Set(oxlintResults.get(file));

        assert.deepEqual(
          fromOxlint,
          new Set([...expected].filter((rule) => !ESLINT_ONLY.has(rule))),
        );
      });

      it(`leaves ESLint only the ESLint-only rules for ${file} in hybrid mode`, () => {
        const expected = new Set(eslintResults.get(file));
        const fromHybrid = new Set(hybridResults.get(file));

        assert.deepEqual(
          fromHybrid,
          new Set([...expected].filter((rule) => ESLINT_ONLY.has(rule))),
        );
      });
    }

    describe("presets", () => {
      /** @type {string} */
      let outDir;

      before(async () => {
        outDir = await mkdtemp(path.join(tmpdir(), "conf-oxlint-"));
      });

      after(async () => {
        await rm(outDir, { recursive: true, force: true });
      });

      it("are up to date with the ESLint configs (run `pnpm generate:oxlint`)", async () => {
        for (const file of await generateAll(outDir)) {
          const committed = path.join(import.meta.dirname, "../src/oxlint", path.basename(file));

          assert.equal(await readFile(file, "utf8"), await readFile(committed, "utf8"), file);
        }
      });
    });
  });

  // The fixture installs TypeScript the way the TypeScript team recommends for
  // 7.0: `@typescript/native` is 7.0 and provides `tsc`; `typescript` is an
  // alias for `@typescript/typescript6`, which provides `tsc6` and the API that
  // typescript-eslint, knip and dependency-cruiser load.
  describe("typescript", () => {
    for (const { version, bin } of [
      { version: 7, bin: "@typescript/native/bin/tsc" },
      { version: 6, bin: "typescript/bin/tsc6" },
    ]) {
      it(`type-checks against the shared tsconfig with TypeScript ${version}`, async () => {
        // From the fixture's node_modules: the compiler a consumer would run.
        const tsc = path.join(reactApp, "node_modules", bin);

        await assert.doesNotReject(
          execFileAsync(process.execPath, [tsc, "--noEmit", "--pretty", "false"], {
            cwd: reactApp,
          }),
        );
      });
    }

    it("gives tools the TypeScript 6 API under the name `typescript`", () => {
      /** @type {{ version: string }} */
      const ts = fromFixture("typescript");

      assert.match(ts.version, /^6\./u);
    });
  });

  describe("prettier", () => {
    it("resolves the shared Tailwind config from the consumer's prettier.config.js", async () => {
      const resolved = await prettier.resolveConfig(path.join(reactApp, "src/valid/button.tsx"));
      const { default: shared } = await import("../src/prettier/tailwind.js");
      const { overrides: _overrides, ...options } = shared;

      assert.deepEqual(resolved, { ...options, tailwindStylesheet: "./src/styles.css" });
    });

    it("leaves fixture sources that are already formatted untouched", async () => {
      for (const file of ["src/valid/button.tsx", "src/valid/tabs.tsx", "src/valid/format.ts"]) {
        const filepath = path.join(reactApp, file);
        const source = await readFile(filepath, "utf8");
        const options = await prettier.resolveConfig(filepath);

        assert.equal(await prettier.check(source, { ...options, filepath }), true, file);
      }
    });

    it("sorts Tailwind classes", async () => {
      const filepath = path.join(reactApp, "src/valid/sorted.tsx");
      const options = await prettier.resolveConfig(filepath);
      const output = await prettier.format(
        'export const box = <div className="p-4 flex text-sm items-center" />;\n',
        { ...options, filepath },
      );

      assert.match(output, /className="flex items-center p-4 text-sm"/u);
    });
  });

  describe("dependency-cruiser", () => {
    it("reports exactly the cross-feature import and the import cycle", async () => {
      const output = await runBin("dependency-cruiser", ["src", "--output-type", "json"]);
      /** @type {{ summary: { violations: Array<{ rule: { name: string }, from: string, to: string }> } }} */
      const report = JSON.parse(output);

      assert.deepEqual(
        report.summary.violations.map(({ rule, from, to }) => `${rule.name}: ${from} → ${to}`),
        [
          "no-circular: src/architecture/cycle-a.ts → src/architecture/cycle-b.ts",
          "no-cross-feature: src/architecture/features/cart/owner.ts → src/architecture/features/auth/session.ts",
        ],
      );
    });
  });

  describe("knip", () => {
    it("reports exactly the unused file", async () => {
      const output = await runBin("knip", ["--reporter", "json"]);
      /** @type {{ issues: Array<{ file: string, files: unknown[], exports: unknown[], dependencies: unknown[], devDependencies: unknown[] }> }} */
      const report = JSON.parse(output);
      const withIssues = report.issues.filter(
        (issue) =>
          issue.files.length +
            issue.exports.length +
            issue.dependencies.length +
            issue.devDependencies.length >
          0,
      );

      assert.deepEqual(
        withIssues.map((issue) => issue.file),
        ["src/architecture/unused.ts"],
      );
    });
  });
});

describe("fixture: prettier", () => {
  it("formats input.tsx into expected.tsx", async () => {
    const { default: shared } = await import("../src/prettier/index.js");
    const input = await readFile(path.join(fixtures, "prettier/input.tsx"), "utf8");
    const expected = await readFile(path.join(fixtures, "prettier/expected.tsx"), "utf8");

    assert.equal(await prettier.format(input, { ...shared, filepath: "input.tsx" }), expected);
  });
});

describe("package", () => {
  it("exposes every documented entry point", async () => {
    const pkg = JSON.parse(
      await readFile(path.join(import.meta.dirname, "../package.json"), "utf8"),
    );

    for (const entry of Object.keys(pkg.exports)) {
      assert.doesNotThrow(
        () => fromFixture.resolve(path.posix.join(pkg.name, entry)),
        `${entry} does not resolve from a consumer`,
      );
    }
  });
});
