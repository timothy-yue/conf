import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../src/eslint-plugin/rules/one-component-per-file.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** @param {string[]} lines */
function code(...lines) {
  return lines.join("\n");
}

/**
 * @param {string} name
 * @param {string} first
 */
function extraComponent(name, first) {
  return { messageId: "extraComponent", data: { name, first } };
}

/** @param {string} name */
function nonComponentExport(name) {
  return { messageId: "nonComponentExport", data: { name } };
}

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

describe("one-component-per-file", () => {
  ruleTester.run("one-component-per-file", rule, {
    valid: [
      {
        name: "one exported component",
        code: "export function Button({ label }: Props) { return <button>{label}</button>; }",
      },
      {
        name: "private components beside the exported one",
        code: code(
          "function Icon() { return <svg />; }",
          "function Label() { return <span />; }",
          "export function Button() { return <button><Icon /><Label /></button>; }",
        ),
      },
      {
        name: "type-only exports beside the component",
        code: code(
          "export interface Props { readonly label: string }",
          "export type Size = 'sm' | 'lg';",
          "interface Hidden {}",
          "type Alias = string;",
          "export type { Hidden };",
          "export { type Alias };",
          "export function Button({ label }: Props) { return label; }",
        ),
      },
      {
        name: "type exported through a plain specifier",
        code: code(
          "interface Props { readonly label: string }",
          "function Button({ label }: Props) { return label; }",
          "export { Button, Props };",
        ),
      },
      {
        name: "compound component with Object.assign statics counts as one",
        code: code(
          "function TabsRoot({ children }: Props) { return children; }",
          "function List({ children }: ListProps) { return children; }",
          "function Panel({ children }: PanelProps) { return children; }",
          "export const Tabs = Object.assign(TabsRoot, { List, Panel });",
        ),
      },
      {
        name: "the same component exported twice",
        code: code("export function Button() { return null; }", "export default Button;"),
      },
      {
        name: "compound root also exported under its own name",
        code: code(
          "function TabsRoot() { return null; }",
          "function List() { return null; }",
          "export const Tabs = Object.assign(TabsRoot, { List });",
          "export { TabsRoot };",
        ),
      },
      {
        name: "memo wrapper around a local component",
        code: code(
          "function Button() { return null; }",
          "export const MemoButton = React.memo(Button);",
        ),
      },
      {
        name: "memo wrapper around an inline function",
        code: "export const Button = memo(function Button() { return null; });",
      },
      {
        name: "lazy component",
        code: 'export const Settings = React.lazy(() => import("./settings"));',
      },
      {
        name: "default-exported component, exported later",
        code: code("function Page() { return null; }", "export default Page;"),
      },
      {
        name: "files without a component are not checked",
        code: code(
          "export function useThing() { return 1; }",
          "export const SIZES = ['sm', 'lg'];",
          "export const ThemeContext = createContext(null);",
          "export class Store {}",
        ),
      },
      {
        name: "a hook is not a component",
        code: code(
          "export function useToggle() { return true; }",
          "export function useCounter() { return 0; }",
        ),
      },
      {
        name: "overload signatures are type-level",
        code: code("export function Button(): null;", "export function Button() { return null; }"),
      },
    ],
    invalid: [
      {
        name: "two exported components",
        code: code(
          "export function Button() { return null; }",
          "export function IconButton() { return null; }",
        ),
        errors: [extraComponent("IconButton", "Button")],
      },
      {
        name: "a component exported later through a specifier",
        code: code(
          "export function Button() { return null; }",
          "function IconButton() { return null; }",
          "export { IconButton };",
        ),
        errors: [extraComponent("IconButton", "Button")],
      },
      {
        name: "a second component as the default export",
        code: code(
          "export function Button() { return null; }",
          "export default function Page() { return null; }",
        ),
        errors: [extraComponent("default", "Button")],
      },
      {
        name: "two wrapped components",
        code: code(
          "function A() { return null; }",
          "function B() { return null; }",
          "export const MemoA = memo(A);",
          "export const FancyB = forwardRef(B);",
        ),
        errors: [extraComponent("FancyB", "MemoA")],
      },
      {
        name: "constants, hooks, classes and contexts beside a component",
        code: code(
          "export const SIZES = ['sm', 'lg'];",
          "export function useButton() { return 1; }",
          "export class Store {}",
          "export const ButtonContext = React.createContext(null);",
          "export function Button() { return null; }",
        ),
        errors: [
          nonComponentExport("SIZES"),
          nonComponentExport("useButton"),
          nonComponentExport("Store"),
          nonComponentExport("ButtonContext"),
        ],
      },
      {
        name: "a PascalCase constant is not a component",
        code: code(
          "export const ButtonSchema = z.object({});",
          "export function Button() { return null; }",
        ),
        errors: [nonComponentExport("ButtonSchema")],
      },
      {
        name: "value specifiers and destructured exports beside a component",
        code: code(
          "const helper = 1;",
          "export const { a, b } = values;",
          "export { helper as aliased };",
          "export function Button() { return null; }",
        ),
        errors: [nonComponentExport("a"), nonComponentExport("b"), nonComponentExport("aliased")],
      },
      {
        name: "re-exports beside a component",
        code: code(
          "export { thing } from './thing';",
          "export * from './others';",
          "export function Button() { return null; }",
        ),
        errors: [nonComponentExport("thing"), nonComponentExport("*")],
      },
      {
        name: "a non-component default export beside a component",
        code: code("export function Button() { return null; }", "export default { theme: 1 };"),
        errors: [nonComponentExport("default")],
      },
      {
        name: "Object.assign around something that is not a component",
        code: code(
          "export const config = Object.assign({}, defaults);",
          "export function Button() { return null; }",
        ),
        errors: [nonComponentExport("config")],
      },
    ],
  });
});
