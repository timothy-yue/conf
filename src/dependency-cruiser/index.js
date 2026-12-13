/** @import { IConfiguration } from "dependency-cruiser" */

/**
 * Architecture rules for dependency-cruiser. Unused files and dependencies are
 * knip's job; this preset is about the shape of the import graph.
 *
 * ```js
 * // .dependency-cruiser.js
 * import shared from "@conf/config/dependency-cruiser";
 *
 * export default { ...shared };
 * ```
 *
 * Spread the preset: dependency-cruiser's `extends` resolves a file path, not
 * a package's `exports`.
 *
 * @type {IConfiguration}
 */
const config = {
  forbidden: [
    {
      name: "no-circular",
      comment: "Import cycles make load order matter and hide a missing module boundary.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "no-cross-feature",
      comment:
        "A feature folder is a boundary: `features/cart` may not import from `features/auth`. Move shared code to a shared folder instead.",
      severity: "error",
      from: { path: "(^|/)features/([^/]+)/" },
      to: { path: "(^|/)features/([^/]+)/", pathNot: "(^|/)features/$2/" },
    },
    {
      name: "not-to-test",
      comment: "Application code never imports from test files or test helpers.",
      severity: "error",
      from: { pathNot: "\\.(spec|test)\\.[cm]?[jt]sx?$|(^|/)(__tests__|tests?|__mocks__)/" },
      to: { path: "\\.(spec|test)\\.[cm]?[jt]sx?$|(^|/)(__tests__|tests?|__mocks__)/" },
    },
    {
      name: "not-to-dev-dep",
      comment:
        "Code that ships may only import production dependencies. Type-only imports are erased, and a package that is also a peer dependency is provided by the consumer, so both are fine.",
      severity: "error",
      from: {
        path: "^(src|app|lib)/",
        pathNot: "\\.(spec|test|stories)\\.[cm]?[jt]sx?$|\\.d\\.ts$",
      },
      to: {
        dependencyTypes: ["npm-dev"],
        dependencyTypesNot: ["type-only", "npm-peer"],
        pathNot: "node_modules/@types/",
      },
    },
    {
      name: "not-to-unresolvable",
      comment: "An import that resolves to nothing fails at runtime or in the bundler.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: "no-non-package-json",
      comment: "Every imported package is declared in package.json.",
      severity: "error",
      from: {},
      to: { dependencyTypes: ["npm-no-pkg", "npm-unknown"] },
    },
    {
      name: "no-duplicate-dependency-types",
      comment:
        "A package is listed once in package.json, not as both a dependency and a devDependency. A peer dependency that is also a devDependency is the normal pattern for libraries.",
      severity: "error",
      from: {},
      to: { moreThanOneDependencyType: true, dependencyTypesNot: ["type-only", "npm-peer"] },
    },
    {
      name: "not-to-deprecated",
      comment: "Deprecated packages get no fixes, security ones included.",
      severity: "error",
      from: {},
      to: { dependencyTypes: ["deprecated"] },
    },
    {
      name: "no-deprecated-core",
      comment: "Deprecated Node core modules.",
      severity: "error",
      from: {},
      to: {
        dependencyTypes: ["core"],
        path: "^(punycode|domain|constants|sys|_linklist|_stream_wrap)$",
      },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    // Type-only imports are part of the graph: a type cycle is still a cycle.
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
      mainFields: ["module", "main", "types", "typings"],
    },
    skipAnalysisNotInRules: true,
  },
};

export default config;
