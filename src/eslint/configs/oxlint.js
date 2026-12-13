/**
 * @import { Linter } from "eslint"
 * @import { OxlintConfig, OxlintOverride } from "oxlint"
 */

import oxlintPlugin from "eslint-plugin-oxlint";

import { NATIVE_EQUIVALENTS } from "../../oxlint/equivalents.js";

/** @type {Map<string, string>} oxlint native rule → the ESLint rule it replaces */
const REPLACED_BY_NATIVE = new Map(
  Object.entries(NATIVE_EQUIVALENTS).map(([eslintRule, native]) => [native, eslintRule]),
);

/** @param {unknown} value */
function isEnabled(value) {
  const level = Array.isArray(value) ? /** @type {unknown[]} */ (value)[0] : value;

  return level !== "off" && level !== "allow" && level !== 0;
}

/**
 * The configs oxlint merges, in merge order: each `extends` entry (itself
 * flattened) before the config that extends it.
 *
 * @param {OxlintConfig} config
 * @returns {OxlintConfig[]}
 */
function flatten(config) {
  return [...(config.extends ?? []).flatMap(flatten), config];
}

/**
 * @param {OxlintConfig | OxlintOverride} target
 * @returns {string[]}
 */
function jsPluginNames(target) {
  return (target.jsPlugins ?? []).flatMap((entry) =>
    typeof entry === "string" ? [] : [entry.name],
  );
}

/**
 * ESLint rules to switch off because oxlint runs them: rules from JS plugins
 * (same name in both tools) and rules oxlint replaces with a native one.
 *
 * @param {Record<string, unknown>} rules
 * @param {Set<string>} jsPlugins
 * @returns {Record<string, "off">}
 */
function covered(rules, jsPlugins) {
  /** @type {Record<string, "off">} */
  const off = {};

  for (const [rule, value] of Object.entries(rules)) {
    if (!isEnabled(value)) {
      continue;
    }

    const replaced = REPLACED_BY_NATIVE.get(rule);

    if (replaced !== undefined) {
      off[replaced] = "off";
    } else if (jsPlugins.has(rule.slice(0, rule.lastIndexOf("/")))) {
      off[rule] = "off";
    }
  }

  return off;
}

/**
 * Hybrid mode: oxlint runs every rule it can, ESLint runs the rest. Add this
 * last, passing the project's oxlint config, and ESLint switches off each
 * rule that config runs.
 *
 * Type-aware rules count as covered only when the oxlint config sets
 * `options.typeAware`.
 *
 * @param {OxlintConfig} config The project's oxlint config.
 * @returns {Linter.Config[]}
 */
export function oxlint(config) {
  const configs = flatten(config);
  const typeAware = config.options?.typeAware === true;
  const jsPlugins = new Set(
    configs.flatMap((entry) => [entry, ...(entry.overrides ?? [])]).flatMap(jsPluginNames),
  );

  /** @type {OxlintConfig} */
  const merged = {
    categories: Object.assign({}, ...configs.map((entry) => entry.categories ?? {})),
    plugins: [...new Set(configs.flatMap((entry) => entry.plugins ?? []))],
    rules: Object.assign({}, ...configs.map((entry) => entry.rules ?? {})),
    overrides: configs.flatMap((entry) => entry.overrides ?? []),
  };

  const native = oxlintPlugin.buildFromOxlintConfig(merged, { typeAware });

  /** @type {Linter.Config[]} */
  const fromJsPlugins = [
    { name: "@conf/config/oxlint/js-plugins", rules: covered(merged.rules ?? {}, jsPlugins) },
    ...(merged.overrides ?? []).map((override, index) => ({
      name: `@conf/config/oxlint/js-plugins-override-${index}`,
      files: override.files,
      rules: covered(override.rules ?? {}, jsPlugins),
    })),
  ].filter((entry) => Object.keys(entry.rules).length > 0);

  return [
    ...native.map((entry) => ({ ...entry, name: `@conf/config/${entry.name ?? "oxlint"}` })),
    ...fromJsPlugins,
  ];
}
