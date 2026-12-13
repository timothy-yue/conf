import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../src/eslint-plugin/rules/destructure-props.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** @param {string} component */
function errors(component) {
  return [{ messageId: "destructure", data: { component } }];
}

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

describe("destructure-props", () => {
  ruleTester.run("destructure-props", rule, {
    valid: [
      {
        name: "destructured in the signature",
        code: "export function Button({ label }: Props) { return <button>{label}</button>; }",
      },
      {
        name: "destructured with defaults",
        code: 'export function Button({ size = "md" }: Props = {}) { return size; }',
      },
      {
        name: "destructured with a rest element",
        code: "function Button({ label, ...rest }: Props) { return [label, rest]; }",
      },
      {
        name: "no props",
        code: "export function Spacer() { return <div />; }",
      },
      {
        name: "forwardRef render function: only the props are checked",
        code: "function Input({ label }: Props, ref: Ref) { return [label, ref]; }",
      },
      {
        name: "hooks and helpers are not components",
        code: "export function useThing(options: Options) { return options; }",
      },
      {
        name: "function expressions are not components here",
        code: "export const Button = memo(function (props: Props) { return props; });",
      },
    ],
    invalid: [
      {
        name: "props object",
        code: "export function Button(props: Props) { return <button>{props.label}</button>; }",
        errors: errors("Button"),
      },
      {
        name: "props object with a default",
        code: "export function Button(props: Props = {}) { return props; }",
        errors: errors("Button"),
      },
      {
        name: "private component",
        code: "function Icon(props: IconProps) { return props; }",
        errors: errors("Icon"),
      },
      {
        name: "default export",
        code: "export default function Page(props: Props) { return props; }",
        errors: errors("Page"),
      },
      {
        name: "untyped props object",
        code: "function Button(props) { return props; }",
        errors: errors("Button"),
      },
      {
        name: "rest parameter",
        code: "function Button(...args: [Props]) { return args; }",
        errors: errors("Button"),
      },
    ],
  });
});
