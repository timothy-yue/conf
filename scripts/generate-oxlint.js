/**
 * Generates the oxlint presets in `src/oxlint/` from the ESLint configs, so the
 * two can never drift: every rule oxlint implements natively is translated by
 * `@oxlint/migrate`, ESLint plugins that oxlint can load run as JS plugins,
 * and the rest stays ESLint-only (see docs/oxlint.md).
 *
 * Run `pnpm generate:oxlint` after changing a config under `src/eslint/`. The
 * test suite fails while the committed presets are out of date.
 */

import { writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

import migrate from "@oxlint/migrate";
import * as prettier from "prettier";

import { base } from "../src/eslint/configs/base.js";
import { react } from "../src/eslint/configs/react.js";
import { tailwind } from "../src/eslint/configs/tailwind.js";
import { DEFAULT_EXPORT_FILES, SOURCE_FILES, TS_FILES } from "../src/eslint/globs.js";
import { NATIVE_EQUIVALENTS } from "../src/oxlint/equivalents.js";

/** @import { Linter } from "eslint" */
/** @import { OxlintConfig, OxlintOverride, ExternalPluginEntry } from "oxlint" */
/** @typedef {NonNullable<OxlintConfig["plugins"]>} Plugins */
/** @typedef {NonNullable<OxlintConfig["rules"]>} Rules */
/** @typedef {OxlintConfig & { $schema?: string }} MigratedConfig */

const OUT_DIR = path.join(import.meta.dirname, "../src/oxlint");

/**
 * JS plugins, keyed by the specifier `@oxlint/migrate` guesses. Each gets an
 * alias equal to its ESLint namespace, so a rule has the same name in both
 * tools and the hybrid ESLint layer can switch it off by that name.
 */
const JS_PLUGIN_ALIASES = new Map([
  ["@conf/config/eslint-plugin", "conf"],
  ["@eslint-react/eslint-plugin", "@eslint-react"],
  ["@stylistic/eslint-plugin", "@stylistic"],
  ["eslint-plugin-better-tailwindcss", "better-tailwindcss"],
  ["eslint-plugin-perfectionist", "perfectionist"],
]);

/**
 * @param {Linter.Config[]} configs
 * @param {string} rule
 * @returns {Rules[string]} The entry as ESLint has it; oxlint takes the same options.
 */
function ruleEntry(configs, rule) {
  const entry = configs.findLast((config) => config.rules?.[rule] !== undefined)?.rules?.[rule];

  if (entry === undefined) {
    throw new Error(`${rule} is not configured`);
  }

  return /** @type {Rules[string]} */ (entry);
}

/**
 * @param {Plugins | undefined} plugins
 * @param {string[]} added
 * @returns {Plugins}
 */
function withPlugins(plugins, added) {
  return /** @type {Plugins} */ ([...new Set([...(plugins ?? []), ...added])]);
}

/**
 * Gives every JS plugin its ESLint namespace as an alias and renames rules
 * that `@oxlint/migrate` prefixed with the plugin's package name.
 *
 * @template {OxlintConfig | OxlintOverride} T
 * @param {T} target
 * @returns {T}
 */
function aliasJsPlugins(target) {
  if (!target.jsPlugins) {
    return target;
  }

  /** @type {Map<string, string>} specifier → alias */
  const aliases = new Map();

  for (const entry of target.jsPlugins) {
    const specifier = typeof entry === "string" ? entry : entry.specifier;
    const alias = JS_PLUGIN_ALIASES.get(specifier);

    if (alias === undefined) {
      throw new Error(`no alias for JS plugin ${specifier}`);
    }

    aliases.set(specifier, alias);
  }

  const rules = Object.fromEntries(
    Object.entries(target.rules ?? {}).map(([rule, value]) => {
      const specifier = [...aliases.keys()].find((candidate) => rule.startsWith(`${candidate}/`));

      return specifier === undefined
        ? [rule, value]
        : [`${aliases.get(specifier) ?? ""}/${rule.slice(specifier.length + 1)}`, value];
    }),
  );

  /** @type {ExternalPluginEntry[]} */
  const jsPlugins = [...aliases]
    .map(([specifier, name]) => ({ name, specifier }))
    .toSorted((a, b) => a.name.localeCompare(b.name));

  return { ...target, rules, jsPlugins };
}

/**
 * Swaps rules that oxlint implements natively under another name for the
 * native rule, then drops JS plugins that no rule uses any more.
 *
 * @template {OxlintConfig | OxlintOverride} T
 * @param {T} target
 * @returns {T}
 */
function useNativeEquivalents(target) {
  /** @type {string[]} */
  const nativePlugins = [];
  const rules = Object.fromEntries(
    Object.entries(target.rules ?? {}).map(([rule, value]) => {
      const native = NATIVE_EQUIVALENTS[rule];

      if (native === undefined) {
        return [rule, value];
      }

      nativePlugins.push(native.slice(0, native.indexOf("/")));

      return [native, value];
    }),
  );

  const used = new Set(Object.keys(rules).map((rule) => rule.slice(0, rule.lastIndexOf("/"))));
  const jsPlugins = target.jsPlugins?.filter(
    (entry) => typeof entry === "string" || used.has(entry.name),
  );
  const { jsPlugins: _jsPlugins, ...rest } = target;

  return /** @type {T} */ ({
    ...rest,
    ...(target.rules && { rules }),
    ...(nativePlugins.length > 0 && { plugins: withPlugins(target.plugins, nativePlugins) }),
    ...(jsPlugins && jsPlugins.length > 0 && { jsPlugins }),
  });
}

/**
 * @param {OxlintOverride} override
 * @param {string[]} files
 */
function hasFiles(override, files) {
  return JSON.stringify(override.files) === JSON.stringify(files);
}

/**
 * Rules `@oxlint/migrate` leaves out although oxlint can run them, natively
 * or through a JS plugin.
 *
 * @param {MigratedConfig} config
 * @param {Linter.Config[]} configs
 * @returns {MigratedConfig}
 */
function patchBase(config, configs) {
  const overrides = config.overrides ?? [];

  if (!overrides.some((override) => hasFiles(override, SOURCE_FILES))) {
    throw new Error("no override for source files");
  }

  if (!overrides.some((override) => hasFiles(override, TS_FILES))) {
    throw new Error("no override for TypeScript files");
  }

  return {
    ...config,
    overrides: [
      ...overrides.map((override) => {
        if (hasFiles(override, SOURCE_FILES)) {
          // Import sorting: skipped by the migrator in favour of oxfmt, which
          // is not in use here. Core `sort-imports` is native; perfectionist
          // runs as a JS plugin.
          return {
            ...override,
            rules: /** @type {Rules} */ ({
              ...override.rules,
              "perfectionist/sort-imports": ruleEntry(configs, "perfectionist/sort-imports"),
              "sort-imports": ruleEntry(configs, "sort-imports"),
            }),
            jsPlugins: [...(override.jsPlugins ?? []), "eslint-plugin-perfectionist"],
          };
        }

        if (hasFiles(override, TS_FILES)) {
          // Named exports only: `import/no-default-export` is oxlint's native
          // form of `no-restricted-exports` with `restrictDefaultExports`.
          return {
            ...override,
            rules: /** @type {Rules} */ ({
              ...override.rules,
              "import/no-default-export": "error",
            }),
            plugins: withPlugins(override.plugins, ["import"]),
          };
        }

        return override;
      }),
      // An override that turns a plugin's rule off must list the plugin too,
      // or oxlint ignores the entry.
      {
        files: DEFAULT_EXPORT_FILES,
        plugins: ["import"],
        rules: /** @type {Rules} */ ({ "import/no-default-export": "off" }),
      },
    ],
  };
}

/**
 * @param {string} name
 * @param {Linter.Config[]} configs
 * @param {string} outDir
 * @param {(config: MigratedConfig, configs: Linter.Config[]) => MigratedConfig} [patch]
 */
async function generate(name, configs, outDir, patch) {
  /** @type {string[]} */
  const warnings = [];
  // Rules oxlint cannot run are left to ESLint (see docs/oxlint.md), so the
  // skipped list is not needed here.
  const reporter = {
    addWarning: (/** @type {string} */ message) => {
      warnings.push(message);
    },
    getWarnings: () => warnings,
    markSkipped: () => undefined,
    removeSkipped: () => undefined,
    getSkippedRulesByCategory: () => ({
      nursery: [],
      "type-aware": [],
      unsupported: [],
      "not-implemented": [],
      "js-plugins": [],
    }),
  };

  /** @type {MigratedConfig} */
  const migrated = await migrate(configs, undefined, {
    jsPlugins: true,
    typeAware: true,
    reporter,
  });
  // Whether type-aware rules run is the project's call (it needs
  // oxlint-tsgolint), and `options` is only read from the root config.
  const { $schema: _schema, options: _options, ...rest } = migrated;
  const patched = patch ? patch(rest, configs) : rest;
  const config = useNativeEquivalents(aliasJsPlugins(patched));
  const output = {
    ...config,
    overrides: (config.overrides ?? []).map((override) =>
      useNativeEquivalents(aliasJsPlugins(override)),
    ),
  };

  const file = path.join(outDir, `${name}.json`);
  // Formatted as if it lived in src/oxlint, wherever it is written.
  const options = await prettier.resolveConfig(path.join(OUT_DIR, `${name}.json`));
  const json = await prettier.format(JSON.stringify(output), { ...options, filepath: file });

  await writeFile(file, json);

  return { file, warnings };
}

/**
 * Writes every preset into `outDir`; returns the paths written.
 *
 * @param {string} [outDir]
 */
export async function generateAll(outDir = OUT_DIR) {
  const results = await Promise.all([
    generate("base", base, outDir, patchBase),
    generate("react", react, outDir),
    generate("tailwind", tailwind, outDir),
  ]);

  return results.map((result) => result.file);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  for (const file of await generateAll()) {
    console.warn(`wrote ${path.relative(process.cwd(), file)}`);
  }
}
