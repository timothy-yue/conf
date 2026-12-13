import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../src/eslint-plugin/rules/jsx-boolean-shorthand.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** @param {string} name */
function shorthand(name) {
  return { messageId: "shorthand", data: { name } };
}

const valid = [
  { name: "shorthand", code: "<Button disabled />" },
  { name: "false", code: "<Button disabled={false} />" },
  { name: "string", code: '<Button label="true" />' },
  { name: "expression", code: "<Button disabled={isSaving} />" },
  { name: "string literal in braces", code: '<Button label={"true"} />' },
  { name: "spread", code: "<Button {...props} />" },
];

const invalid = [
  {
    name: "literal true",
    code: "<Button disabled={true} />",
    output: "<Button disabled />",
    errors: [shorthand("disabled")],
  },
  {
    name: "several props",
    code: '<input type="checkbox" checked={true} readOnly={true} />',
    output: '<input type="checkbox" checked readOnly />',
    errors: [shorthand("checked"), shorthand("readOnly")],
  },
  {
    name: "element with children",
    code: "<Dialog open={true}>Hi</Dialog>",
    output: "<Dialog open>Hi</Dialog>",
    errors: [shorthand("open")],
  },
  {
    name: "namespaced name",
    code: "<svg xlink:show={true} />",
    output: "<svg xlink:show />",
    errors: [shorthand("xlink:show")],
  },
  {
    name: "no fix when a comment would be lost",
    code: "<Button disabled={/* always */ true} />",
    output: null,
    errors: [shorthand("disabled")],
  },
];

describe("jsx-boolean-shorthand", () => {
  describe("default parser", () => {
    new RuleTester({
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    }).run("jsx-boolean-shorthand", rule, { valid, invalid });
  });

  describe("typescript parser", () => {
    new RuleTester({
      languageOptions: {
        parser: tseslint.parser,
        parserOptions: { ecmaFeatures: { jsx: true } },
      },
    }).run("jsx-boolean-shorthand", rule, {
      valid: [...valid, { name: "generic component", code: "<List<string> items={[]} sorted />" }],
      invalid: [
        ...invalid,
        {
          name: "generic component",
          code: "<List<string> sorted={true} />",
          output: "<List<string> sorted />",
          errors: [shorthand("sorted")],
        },
      ],
    });
  });
});
