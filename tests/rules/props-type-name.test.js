import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../src/eslint-plugin/rules/props-type-name.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** @param {string[]} lines */
function code(...lines) {
  return lines.join("\n");
}

/**
 * @param {string} component
 * @param {string} expected
 */
function wrongName(component, expected) {
  return [{ messageId: "wrongName", data: { component, expected } }];
}

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

describe("props-type-name", () => {
  ruleTester.run("props-type-name", rule, {
    valid: [
      {
        name: "exported component typed as Props",
        code: "export function Button({ label }: Props) { return <button>{label}</button>; }",
      },
      {
        name: "default-exported component typed as Props",
        code: "export default function Button({ label }: Props) { return <b>{label}</b>; }",
      },
      {
        name: "exported later through a specifier",
        code: code("function Button({ label }: Props) { return label; }", "export { Button };"),
      },
      {
        name: "exported later as the default",
        code: code("function Button({ label }: Props) { return label; }", "export default Button;"),
      },
      {
        name: "generic Props",
        code: "export function List<T>({ items }: Props<T>) { return items; }",
      },
      {
        name: "props with a default value",
        code: "export function Button({ size }: Props = {}) { return size; }",
      },
      {
        name: "private component typed as <Name>Props",
        code: code(
          "function Icon({ name }: IconProps) { return name; }",
          "export function Button({ label }: Props) { return [label, Icon]; }",
        ),
      },
      {
        name: "compound component: Object.assign root and private parts",
        code: code(
          "function TabsRoot({ children }: Props) { return children; }",
          "function List({ children }: ListProps) { return children; }",
          "function Panel({ children }: PanelProps) { return children; }",
          "export const Tabs = Object.assign(TabsRoot, { List, Panel });",
        ),
      },
      {
        name: "memo wrapper",
        code: code(
          "function Button({ label }: Props) { return label; }",
          "export const MemoButton = React.memo(Button);",
        ),
      },
      {
        name: "forwardRef wrapper, nested in Object.assign",
        code: code(
          "function Input({ label }: Props, ref: Ref) { return [label, ref]; }",
          "export const Field = Object.assign(forwardRef(Input), { displayName: 'Field' });",
        ),
      },
      {
        name: "wrapper through an intermediate variable and a type assertion",
        code: code(
          "function Button({ label }: Props) { return label; }",
          "const Memoized = memo(Button);",
          "export default Memoized as typeof Memoized;",
        ),
      },
      {
        name: "component without props",
        code: "export function Spacer() { return <div />; }",
      },
      {
        name: "untyped props are not this rule's concern",
        code: "export function Button({ label }) { return label; }",
      },
      {
        name: "hooks and lowercase functions are not components",
        code: "export function useThing({ id }: { id: string }) { return id; }",
      },
    ],
    invalid: [
      {
        name: "inline object type on an exported component",
        code: "export function Button({ label }: { label: string }) { return label; }",
        errors: [{ messageId: "inlineType", data: { component: "Button", expected: "Props" } }],
      },
      {
        name: "inline object type on a private component",
        code: "function Icon({ name }: { name: string }) { return name; }",
        errors: [{ messageId: "inlineType", data: { component: "Icon", expected: "IconProps" } }],
      },
      {
        name: "exported component typed as <Name>Props",
        code: "export function Button({ label }: ButtonProps) { return label; }",
        errors: wrongName("Button", "Props"),
      },
      {
        name: "private component typed as Props",
        code: code(
          "function Icon({ name }: Props) { return name; }",
          "export function Button({ label }: Props) { return [label, Icon]; }",
        ),
        errors: wrongName("Icon", "IconProps"),
      },
      {
        name: "compound part typed as Props",
        code: code(
          "function TabsRoot({ children }: Props) { return children; }",
          "function List({ children }: Props) { return children; }",
          "export const Tabs = Object.assign(TabsRoot, { List });",
        ),
        errors: wrongName("List", "ListProps"),
      },
      {
        name: "intersection type",
        code: "export function Button({ label }: Props & Extra) { return label; }",
        errors: wrongName("Button", "Props"),
      },
      {
        name: "utility type around Props",
        code: "export function Button({ label }: Readonly<Props>) { return label; }",
        errors: wrongName("Button", "Props"),
      },
      {
        name: "qualified name",
        code: "export function Button({ label }: Ui.Props) { return label; }",
        errors: wrongName("Button", "Props"),
      },
      {
        name: "with a default value",
        code: "export function Button({ size }: { size?: string } = {}) { return size; }",
        errors: [{ messageId: "inlineType", data: { component: "Button", expected: "Props" } }],
      },
      {
        name: "nested component is never exported",
        code: code(
          "export function Outer({ a }: Props) {",
          "  function Inner({ b }: Props) { return b; }",
          "  return [a, Inner];",
          "}",
        ),
        errors: wrongName("Inner", "InnerProps"),
      },
    ],
  });
});
