/** @import { ESLint } from "eslint" */

import destructureProps from "./rules/destructure-props.js";
import filenameCase from "./rules/filename-case.js";
import jsxBooleanShorthand from "./rules/jsx-boolean-shorthand.js";
import noParentImports from "./rules/no-parent-imports.js";
import noReExports from "./rules/no-re-exports.js";
import oneComponentPerFile from "./rules/one-component-per-file.js";
import propsTypeName from "./rules/props-type-name.js";
import reactImportFirst from "./rules/react-import-first.js";
import reactNamespaceImport from "./rules/react-namespace-import.js";
import todoFormat from "./rules/todo-format.js";

/**
 * Custom rules. Registered under the `conf` namespace by the shared configs,
 * e.g. `conf/react-import-first`, in ESLint and, as a JS plugin, in oxlint.
 *
 * @type {ESLint.Plugin}
 */
const plugin = {
  meta: {
    name: "@conf/config/eslint-plugin",
  },
  rules: {
    "destructure-props": destructureProps,
    "filename-case": filenameCase,
    "jsx-boolean-shorthand": jsxBooleanShorthand,
    "no-parent-imports": noParentImports,
    "no-re-exports": noReExports,
    "one-component-per-file": oneComponentPerFile,
    "props-type-name": propsTypeName,
    "react-import-first": reactImportFirst,
    "react-namespace-import": reactNamespaceImport,
    "todo-format": todoFormat,
  },
};

export default plugin;
