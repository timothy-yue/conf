import type { ESLint, Linter } from "eslint";
import type { OxlintConfig } from "oxlint";

/**
 * Strict baseline: `eslint:recommended` + typescript-eslint strict,
 * type-checked, plus import order, naming, blank-line and comment rules.
 */
export declare const base: Linter.Config[];

/** React layer: hooks, React Compiler rules, JSX and component rules. Add after `base`. */
export declare const react: Linter.Config[];

/** Tailwind layer: conflicting and duplicate classes. Add after `base`. */
export declare const tailwind: Linter.Config[];

/**
 * Hybrid mode. Add last, passing the project's oxlint config: ESLint then
 * switches off every rule that oxlint runs.
 */
export declare function oxlint(config: OxlintConfig): Linter.Config[];

/** The custom rules plugin, registered by the configs as `conf`. */
export declare const plugin: ESLint.Plugin;

export declare const TS_FILES: string[];
export declare const JS_FILES: string[];
export declare const SOURCE_FILES: string[];
export declare const IGNORED: string[];
/** Files that frameworks load by their default export; exempt from named-exports-only. */
export declare const DEFAULT_EXPORT_FILES: string[];

declare const configs: {
  base: Linter.Config[];
  react: Linter.Config[];
  tailwind: Linter.Config[];
};

export default configs;
