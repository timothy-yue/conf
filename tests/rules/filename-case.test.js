import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../src/eslint-plugin/rules/filename-case.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const code = "export {};";

/**
 * @param {string} filename
 * @param {string} [name]
 */
function ok(filename, name = filename) {
  return { name, code, filename: `/project/src/${filename}` };
}

/**
 * @param {string} filename
 * @param {string} suggestion
 */
function bad(filename, suggestion) {
  return {
    name: `${filename} -> ${suggestion}`,
    code,
    filename: `/project/src/${filename}`,
    errors: [{ messageId: "notKebab", data: { name: filename, suggestion } }],
  };
}

const valid = [
  ok("button.tsx"),
  ok("user-card.tsx"),
  ok("use-debounce.ts"),
  ok("button.test.tsx"),
  ok("vite.config.ts"),
  ok("next-env.d.ts"),
  ok("v2-client.ts"),
  ok("404.tsx"),
  ok("_app.tsx"),
  ok("_document.tsx"),
  ok("__root.tsx"),
  ok("+page.ts"),
  ok("$postId.tsx"),
  ok("$post-id.tsx"),
  ok("$.tsx", "a bare $ splat route"),
  ok("posts.$postId.edit.tsx"),
  ok("[id].tsx"),
  ok("[...slug].tsx"),
  ok("[[...slug]].tsx"),
  ok("[userId].tsx"),
  ok("(marketing).tsx"),
  ok(".eslintrc.js", "a dotfile"),
  {
    name: "ignored by pattern",
    code,
    filename: "/project/src/README_ASSETS.ts",
    options: [{ ignore: ["^README"] }],
  },
  { name: "text without a file name", code },
];

const invalid = [
  bad("UserCard.tsx", "user-card.tsx"),
  bad("useDebounce.ts", "use-debounce.ts"),
  bad("API.ts", "api.ts"),
  bad("APIClient.ts", "api-client.ts"),
  bad("user_card.tsx", "user-card.tsx"),
  bad("Button.test.tsx", "button.test.tsx"),
  bad("_App.tsx", "_app.tsx"),
  bad("__Root.tsx", "__root.tsx"),
  bad("[user_id].tsx", "[user-id].tsx"),
  bad(".Prettierrc.js", ".prettierrc.js"),
];

describe("filename-case", () => {
  describe("default parser", () => {
    new RuleTester().run("filename-case", rule, { valid, invalid });
  });

  describe("typescript parser", () => {
    new RuleTester({ languageOptions: { parser: tseslint.parser } }).run("filename-case", rule, {
      valid: [ok("button.tsx"), ok("[id].tsx")],
      invalid: [bad("UserCard.tsx", "user-card.tsx")],
    });
  });
});
