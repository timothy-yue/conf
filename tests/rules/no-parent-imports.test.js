import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../src/eslint-plugin/rules/no-parent-imports.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const errors = [{ messageId: "parentImport" }];

const valid = [
  { name: "sibling import", code: 'import { a } from "./a";' },
  { name: "child import", code: 'import { a } from "./lib/a";' },
  { name: "alias import", code: 'import { a } from "@/lib/a";' },
  { name: "package import", code: 'import { z } from "zod";' },
  { name: "a name that merely starts with dots", code: 'import { a } from "..a";' },
  { name: "dynamic import of a sibling", code: 'const a = import("./a");' },
  { name: "dynamic import with an expression", code: "const a = import(path);" },
  {
    name: "dynamic import with a template that has substitutions",
    // oxlint-disable-next-line no-template-curly-in-string -- Source code, not a template.
    code: "const a = import(`../${name}`);",
  },
  { name: "require of a sibling", code: 'const a = require("./a");' },
  { name: "require with two arguments is not a module load", code: 'require("../a", 1);' },
  { name: "a method called require", code: 'loader.require("../a");' },
  { name: "local export", code: "const a = 1; export { a };" },
];

const invalid = [
  { name: "parent import", code: 'import { a } from "../a";', errors },
  { name: "grandparent import", code: 'import { a } from "../../lib/a";', errors },
  { name: "bare parent", code: 'import a from "..";', errors },
  { name: "side-effect import", code: 'import "../polyfill";', errors },
  { name: "re-export", code: 'export { a } from "../a";', errors },
  { name: "export all", code: 'export * from "../a";', errors },
  { name: "dynamic import", code: 'const a = import("../a");', errors },
  { name: "dynamic import with a plain template", code: "const a = import(`../a`);", errors },
  { name: "require", code: 'const a = require("../a");', errors },
  {
    name: "the message names the alias option",
    code: 'import { a } from "../a";',
    options: [{ alias: "~/" }],
    errors: [
      {
        message:
          'Import "../a" reaches into a parent directory. Use the `~/` alias for anything outside this folder, or a `./` path for siblings and children.',
      },
    ],
  },
];

describe("no-parent-imports", () => {
  describe("default parser", () => {
    new RuleTester().run("no-parent-imports", rule, { valid, invalid });
  });

  describe("typescript parser", () => {
    const ruleTester = new RuleTester({
      languageOptions: { parser: tseslint.parser },
    });

    ruleTester.run("no-parent-imports", rule, {
      valid: [
        ...valid,
        { name: "type import of a sibling", code: 'import type { A } from "./a";' },
        { name: "import type of a sibling", code: 'type A = import("./a").A;' },
      ],
      invalid: [
        ...invalid,
        { name: "type import", code: 'import type { A } from "../a";', errors },
        { name: "type re-export", code: 'export type { A } from "../a";', errors },
        { name: "import type in a type position", code: 'type A = import("../a").A;', errors },
      ],
    });
  });
});
