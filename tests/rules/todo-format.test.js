import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../src/eslint-plugin/rules/todo-format.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const errors = [{ messageId: "format" }];

/** @param {string[]} lines */
function code(...lines) {
  return lines.join("\n");
}

const valid = [
  { name: "issue number", code: "// TODO(#123): drop after the v2 API ships." },
  { name: "tracker key", code: "// TODO(PROJ-42): handle retries." },
  { name: "owner", code: "// FIXME(alice): flaky on Safari." },
  { name: "owner with a handle", code: "// TODO(@alice): remove the flag." },
  { name: "dotted owner", code: "// TODO(jane.doe): tidy up." },
  { name: "block comment", code: "/* TODO(#1): something. */" },
  {
    name: "JSDoc line",
    code: code("/**", " * Formats a price.", " * TODO(#9): support more currencies.", " */"),
  },
  { name: "JSDoc @todo tag is left alone", code: code("/**", " * @todo tidy this", " */") },
  { name: "a word that only starts with todo", code: "// Todos are listed below." },
  { name: "lowercase todo mid-sentence", code: "// Update the todo list when done." },
  { name: "ordinary comment", code: "// Retry once: the token may have just expired." },
  { name: "a TODO inside a string is not a comment", code: 'const s = "TODO fix";' },
];

const invalid = [
  { name: "bare TODO", code: "// TODO fix this", errors },
  { name: "lowercase todo", code: "// todo fix this", errors },
  { name: "TODO with a colon only", code: "// TODO: fix this", errors },
  { name: "FIXME without owner", code: "// FIXME this breaks", errors },
  { name: "empty owner", code: "// TODO(): fix", errors },
  { name: "missing space after colon", code: "// TODO(#1):fix", errors },
  { name: "missing description", code: "// TODO(#1):", errors },
  { name: "uppercase TODO mid-sentence", code: "// Remember the TODO here", errors },
  { name: "block comment", code: "/* TODO fix */", errors },
  {
    name: "second line of a block comment",
    code: code("/**", " * Formats a price.", " * TODO support more currencies.", " */"),
    errors: [{ messageId: "format", line: 3 }],
  },
  {
    name: "each bad comment is reported",
    code: code("// TODO one", "const a = 1; // FIXME two", "// TODO(#3): fine"),
    errors: [
      { messageId: "format", line: 1 },
      { messageId: "format", line: 2 },
    ],
  },
];

describe("todo-format", () => {
  describe("default parser", () => {
    new RuleTester().run("todo-format", rule, { valid, invalid });
  });

  describe("typescript parser", () => {
    new RuleTester({ languageOptions: { parser: tseslint.parser } }).run("todo-format", rule, {
      valid: [...valid, { name: "in a type", code: "type A = string; // TODO(#5): narrow." }],
      invalid: [...invalid, { name: "in a type", code: "type A = string; // TODO narrow", errors }],
    });
  });
});
