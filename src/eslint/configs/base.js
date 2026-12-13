import js from "@eslint/js";
import stylistic from "@stylistic/eslint-plugin";
import perfectionist from "eslint-plugin-perfectionist";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

import plugin from "../../eslint-plugin/index.js";
import { DEFAULT_EXPORT_FILES, IGNORED, JS_FILES, SOURCE_FILES, TS_FILES } from "../globs.js";

/**
 * Destructure object properties read into a same-named variable; leave arrays,
 * assignments and renamed properties alone, where destructuring reads worse.
 */
const PREFER_DESTRUCTURING = [
  {
    VariableDeclarator: { array: false, object: true },
    AssignmentExpression: { array: false, object: false },
  },
  { enforceForRenamedProperties: false },
];

/**
 * Comments are sentences, so they start with a capital letter. Tool pragmas
 * and URLs are not sentences: their first word is matched against this
 * pattern and skipped. ESLint's own directives are skipped by the rule itself.
 */
const COMMENT_PRAGMAS = [
  "biome-ignore",
  "c8",
  "https?:",
  "istanbul",
  "oxlint",
  "prettier-ignore",
  "tslint",
  "v8",
  "webpack\\w*",
].join("|");

/**
 * Blank lines split a function into paragraphs: declarations, then what
 * happens, then the result. Prettier keeps single blank lines, so these never
 * fight the formatter.
 */
const PADDING = [
  // Every `return` stands apart, unless it is the first statement of its block.
  { blankLine: "always", prev: "*", next: "return" },
  // A run of declarations ends with a blank line, but stays together.
  { blankLine: "always", prev: ["const", "let", "var", "using"], next: "*" },
  {
    blankLine: "any",
    prev: ["const", "let", "var", "using"],
    next: ["const", "let", "var", "using"],
  },
  // Multi-line blocks (if, for, try, functions) get space on both sides.
  { blankLine: "always", prev: "*", next: "multiline-block-like" },
  { blankLine: "always", prev: "multiline-block-like", next: "*" },
  // Directives and imports form the header of a file.
  { blankLine: "always", prev: "directive", next: "*" },
  { blankLine: "any", prev: "directive", next: "directive" },
  { blankLine: "always", prev: "import", next: "*" },
  { blankLine: "any", prev: "import", next: "import" },
];

/**
 * Import statements in groups separated by blank lines: React, side effects,
 * Node built-ins, packages, the `@/` alias, relative paths, then styles. A
 * type import sits with the value imports from the same source; for `react`
 * it comes right after the namespace import, which `conf/react-import-first`
 * keeps first.
 */
const IMPORT_ORDER = {
  type: "natural",
  ignoreCase: true,
  internalPattern: ["^@/"],
  customGroups: [
    { groupName: "react", elementNamePattern: "^react$", modifiers: ["value"] },
    { groupName: "react-type", elementNamePattern: "^react$", modifiers: ["type"] },
  ],
  groups: [
    "react",
    { newlinesBetween: 0 },
    "react-type",
    "side-effect",
    "builtin",
    "external",
    "internal",
    ["parent", "sibling", "index"],
    "side-effect-style",
    "style",
    "unknown",
  ],
  newlinesBetween: 1,
};

/** Booleans read as yes/no questions: `isOpen`, `hasItems`, `shouldRetry`. */
const BOOLEAN_PREFIXES = ["is", "has", "should", "can", "did", "will"];

/**
 * Names. Values are camelCase; components, schemas and other constructs that
 * act like types may be PascalCase; module-level constants may be UPPER_CASE.
 * Types are PascalCase with no `I` or `T` prefix. Boolean variables and
 * parameters take a question prefix, but destructured booleans keep the
 * name they were given, so props like `disabled` match the DOM.
 *
 * Property names are free: they mirror APIs, HTTP headers and DOM attributes.
 */
const NAMING_CONVENTION = [
  { selector: "default", format: ["camelCase"] },

  { selector: "import", format: null },

  { selector: "variable", format: ["camelCase", "PascalCase"] },
  {
    selector: "variable",
    modifiers: ["const", "global"],
    format: ["camelCase", "PascalCase", "UPPER_CASE"],
  },
  { selector: "variable", modifiers: ["unused"], format: null, leadingUnderscore: "allow" },
  {
    selector: "variable",
    types: ["boolean"],
    format: ["PascalCase"],
    prefix: BOOLEAN_PREFIXES,
  },
  { selector: "variable", modifiers: ["destructured"], types: ["boolean"], format: null },

  { selector: "parameter", format: ["camelCase"] },
  { selector: "parameter", modifiers: ["destructured"], format: ["camelCase", "PascalCase"] },
  { selector: "parameter", modifiers: ["unused"], format: null, leadingUnderscore: "allow" },
  {
    selector: "parameter",
    types: ["boolean"],
    format: ["PascalCase"],
    prefix: BOOLEAN_PREFIXES,
  },
  { selector: "parameter", modifiers: ["destructured"], types: ["boolean"], format: null },

  { selector: "function", format: ["camelCase", "PascalCase"] },

  { selector: "typeLike", format: ["PascalCase"] },
  {
    selector: "interface",
    format: ["PascalCase"],
    custom: { regex: "^I[A-Z]", match: false },
  },
  {
    selector: "typeAlias",
    format: ["PascalCase"],
    custom: { regex: "^T[A-Z]", match: false },
  },

  {
    selector: [
      "objectLiteralProperty",
      "objectLiteralMethod",
      "typeProperty",
      "typeMethod",
      "enumMember",
    ],
    format: null,
  },
];

/**
 * Strict baseline for every project.
 *
 * - All source files: `eslint:recommended` plus correctness, consistency,
 *   import order, blank-line and comment rules.
 * - TypeScript files: typescript-eslint `strictTypeChecked` and
 *   `stylisticTypeChecked`, with type information from the nearest tsconfig,
 *   plus naming, module-boundary and module-structure rules.
 *
 * Prettier owns layout. The few layout rules here (blank lines between
 * statements, comment spacing) cover what Prettier leaves alone.
 */
export const base = defineConfig(
  globalIgnores(IGNORED, "@conf/config/ignores"),

  {
    name: "@conf/config/base",
    files: SOURCE_FILES,
    extends: [js.configs.recommended],
    plugins: {
      "@stylistic": stylistic,
      conf: plugin,
      perfectionist,
    },
    linterOptions: {
      reportUnusedDisableDirectives: "error",
      reportUnusedInlineConfigs: "error",
    },
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: globals["shared-node-browser"],
    },
    rules: {
      // Correctness
      "array-callback-return": ["error", { checkForEach: true }],
      "no-constructor-return": "error",
      "no-promise-executor-return": "error",
      "no-self-compare": "error",
      "no-template-curly-in-string": "error",
      "no-unmodified-loop-condition": "error",
      "no-unreachable-loop": "error",

      // Footguns
      eqeqeq: ["error", "always"],
      "guard-for-in": "error",
      "no-alert": "error",
      "no-caller": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-eval": "error",
      "no-extend-native": "error",
      "no-implicit-coercion": "error",
      "no-new-func": "error",
      "no-new-wrappers": "error",
      "no-param-reassign": ["error", { props: true }],
      "no-proto": "error",
      "no-return-assign": ["error", "always"],
      "no-sequences": "error",
      "no-var": "error",
      radix: "error",

      // Consistency
      "arrow-body-style": ["error", "as-needed"],
      curly: ["error", "all"],
      "default-case-last": "error",
      "func-style": ["error", "declaration"],
      "logical-assignment-operators": ["error", "always", { enforceForIfStatements: true }],
      "new-cap": ["error", { capIsNew: false }],
      "no-else-return": ["error", { allowElseIf: false }],
      "no-extra-bind": "error",
      "no-labels": "error",
      "no-lone-blocks": "error",
      "no-lonely-if": "error",
      "no-multi-assign": "error",
      "no-negated-condition": "error",
      "no-nested-ternary": "error",
      "no-object-constructor": "error",
      "no-undef-init": "error",
      "no-unneeded-ternary": "error",
      "no-useless-call": "error",
      "no-useless-computed-key": "error",
      "no-useless-concat": "error",
      "no-useless-rename": "error",
      "no-useless-return": "error",
      "object-shorthand": ["error", "always"],
      "one-var": ["error", "never"],
      "operator-assignment": ["error", "always"],
      "prefer-arrow-callback": "error",
      "prefer-const": "error",
      "prefer-destructuring": ["error", ...PREFER_DESTRUCTURING],
      "prefer-exponentiation-operator": "error",
      "prefer-numeric-literals": "error",
      "prefer-object-has-own": "error",
      "prefer-object-spread": "error",
      "prefer-regex-literals": ["error", { disallowRedundantWrapping: true }],
      "prefer-rest-params": "error",
      "prefer-spread": "error",
      "prefer-template": "error",
      "symbol-description": "error",
      yoda: "error",

      // Imports: statements in groups, names within a statement sorted.
      "perfectionist/sort-imports": ["error", IMPORT_ORDER],
      "sort-imports": ["error", { ignoreCase: true, ignoreDeclarationSort: true }],

      // Spacing and comments
      "@stylistic/padding-line-between-statements": ["error", ...PADDING],
      "@stylistic/spaced-comment": [
        "error",
        "always",
        {
          line: { markers: ["/", "#region", "#endregion"] },
          block: { markers: ["!"], exceptions: ["*"], balanced: true },
        },
      ],
      "capitalized-comments": [
        "error",
        "always",
        { ignorePattern: COMMENT_PRAGMAS, ignoreConsecutiveComments: true },
      ],
      "conf/todo-format": "error",
    },
  },

  {
    // In a TypeScript project, plain JS files are tooling: configs and scripts.
    name: "@conf/config/base/javascript",
    files: JS_FILES,
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      "no-shadow": "error",
      "no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" },
      ],
    },
  },

  {
    name: "@conf/config/base/typescript",
    files: TS_FILES,
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
      },
    },
    rules: {
      // Imports and exports: explicit about what is a type, so that
      // `verbatimModuleSyntax` never leaves a surprise runtime import behind.
      "@typescript-eslint/consistent-type-exports": [
        "error",
        { fixMixedExportsWithInlineTypeSpecifier: false },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "separate-type-imports" },
      ],
      "@typescript-eslint/no-import-type-side-effects": "error",

      // Stricter than the presets
      "@typescript-eslint/array-type": ["error", { default: "array-simple" }],
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/default-param-last": "error",
      "@typescript-eslint/explicit-module-boundary-types": "error",
      "@typescript-eslint/method-signature-style": ["error", "property"],
      "@typescript-eslint/naming-convention": ["error", ...NAMING_CONVENTION],
      "@typescript-eslint/no-shadow": "error",
      "@typescript-eslint/no-unnecessary-qualifier": "error",
      "@typescript-eslint/no-useless-empty-export": "error",
      "@typescript-eslint/prefer-readonly": "error",
      "prefer-destructuring": "off",
      "@typescript-eslint/prefer-destructuring": ["error", ...PREFER_DESTRUCTURING],
      "@typescript-eslint/promise-function-async": "error",
      "@typescript-eslint/require-array-sort-compare": ["error", { ignoreStringArrays: true }],
      "@typescript-eslint/strict-boolean-expressions": [
        "error",
        {
          allowString: false,
          allowNumber: false,
          allowNullableObject: true,
          allowNullableBoolean: true,
          allowNullableString: false,
          allowNullableNumber: false,
          allowNullableEnum: false,
          allowAny: false,
        },
      ],
      "@typescript-eslint/switch-exhaustiveness-check": [
        "error",
        { considerDefaultExhaustiveForUnions: true },
      ],

      // Modules: kebab-case files, imported directly (no barrels) through the
      // `@/` alias rather than `../`, with named exports only.
      "conf/filename-case": "error",
      "conf/no-parent-imports": "error",
      "conf/no-re-exports": "error",
      "no-restricted-exports": [
        "error",
        {
          restrictDefaultExports: {
            direct: true,
            named: true,
            defaultFrom: true,
            namedFrom: true,
            namespaceFrom: true,
          },
        },
      ],

      // Tuned
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "all",
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
    },
  },

  {
    // Frameworks and tools that load a module by its default export.
    name: "@conf/config/base/default-exports",
    files: DEFAULT_EXPORT_FILES,
    rules: {
      "no-restricted-exports": "off",
    },
  },
);
