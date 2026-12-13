/** @import { OxlintConfig, OxlintOverride } from "oxlint" */

import { fileURLToPath } from "node:url";

import baseJson from "./base.json" with { type: "json" };
import reactJson from "./react.json" with { type: "json" };
import tailwindJson from "./tailwind.json" with { type: "json" };

/**
 * JS plugins are dependencies of this package, not of the project, so they
 * are resolved from here to absolute paths before oxlint sees them.
 *
 * @param {OxlintConfig | OxlintOverride} target
 * @returns {OxlintConfig | OxlintOverride}
 */
function resolveJsPlugins(target) {
  if (!target.jsPlugins) {
    return target;
  }

  return {
    ...target,
    jsPlugins: target.jsPlugins.map((entry) =>
      typeof entry === "string"
        ? fileURLToPath(import.meta.resolve(entry))
        : { ...entry, specifier: fileURLToPath(import.meta.resolve(entry.specifier)) },
    ),
  };
}

/**
 * @param {object} json
 * @returns {OxlintConfig}
 */
function load(json) {
  /** @type {OxlintConfig} */
  const config = structuredClone(json);

  return {
    ...resolveJsPlugins(config),
    overrides: (config.overrides ?? []).map(
      (override) => /** @type {OxlintOverride} */ (resolveJsPlugins(override)),
    ),
  };
}

/** The `base` ESLint config, translated for oxlint. */
export const base = load(baseJson);

/** The `react` ESLint config, translated for oxlint. */
export const react = load(reactJson);

/** The `tailwind` ESLint config, translated for oxlint. */
export const tailwind = load(tailwindJson);
