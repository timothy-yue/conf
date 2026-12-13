import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../src/eslint-plugin/rules/no-re-exports.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** @param {string[]} lines */
function code(...lines) {
  return lines.join("\n");
}

const valid = [
  { name: "exported declaration", code: "export function a() {}" },
  { name: "exported const", code: "export const a = 1;" },
  { name: "local export specifier", code: code("const a = 1;", "export { a };") },
  { name: "renamed local export", code: code("function a() {}", "export { a as b };") },
  { name: "default export of a local", code: code("const a = 1;", "export default a;") },
  {
    name: "an import used locally, then a local exported",
    code: code('import { a } from "./a";', "const b = a + 1;", "export { b };"),
  },
  {
    name: "a local that shadows nothing but shares an imported name elsewhere",
    code: code('import { a } from "./a";', "function f() { const a = 2; return a; }", "f(a);"),
  },
];

const invalid = [
  {
    name: "export all",
    code: 'export * from "./a";',
    errors: [{ messageId: "reExport", data: { source: "./a" } }],
  },
  {
    name: "export all as namespace",
    code: 'export * as a from "./a";',
    errors: [{ messageId: "reExport" }],
  },
  {
    name: "named re-export",
    code: 'export { a, b } from "./a";',
    errors: [{ messageId: "reExport" }],
  },
  {
    name: "default re-export",
    code: 'export { default } from "./a";',
    errors: [{ messageId: "reExport" }],
  },
  {
    name: "re-export of an imported binding",
    code: code('import { a } from "./a";', "export { a };"),
    errors: [{ messageId: "reExportImport", data: { name: "a" } }],
  },
  {
    name: "re-export of a default import under another name",
    code: code('import a from "./a";', "export { a as b };"),
    errors: [{ messageId: "reExportImport", data: { name: "a" } }],
  },
  {
    name: "re-export of a namespace import",
    code: code('import * as ns from "./a";', "export { ns };"),
    errors: [{ messageId: "reExportImport", data: { name: "ns" } }],
  },
  {
    name: "only the imported specifier is reported",
    code: code('import { a } from "./a";', "const b = 1;", "export { a, b };"),
    errors: [{ messageId: "reExportImport", data: { name: "a" } }],
  },
];

describe("no-re-exports", () => {
  describe("default parser", () => {
    new RuleTester().run("no-re-exports", rule, { valid, invalid });
  });

  describe("typescript parser", () => {
    const ruleTester = new RuleTester({
      languageOptions: { parser: tseslint.parser },
    });

    ruleTester.run("no-re-exports", rule, {
      valid: [
        ...valid,
        { name: "exported interface", code: "export interface A { readonly a: string }" },
        { name: "local type exported", code: code("type A = string;", "export type { A };") },
      ],
      invalid: [
        ...invalid,
        {
          name: "type re-export",
          code: 'export type { A } from "./a";',
          errors: [{ messageId: "reExport" }],
        },
        {
          name: "type-only export all",
          code: 'export type * from "./a";',
          errors: [{ messageId: "reExport" }],
        },
        {
          name: "re-export of an imported type",
          code: code('import type { A } from "./a";', "export type { A };"),
          errors: [{ messageId: "reExportImport", data: { name: "A" } }],
        },
      ],
    });
  });
});
