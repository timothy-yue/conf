# `conf/one-component-per-file`

Allows at most one exported component per file, and no other runtime exports beside it.

- **Enabled by**: the `react` config, as an error
- **Fixable**: no
- **Options**: none
- **oxlint**: runs in oxlint through the `conf` JS plugin

## Why

- **One file, one component.** A file name tells you what it holds, and `Props` (see [`props-type-name`](props-type-name.md)) is never ambiguous.
- **Fast refresh keeps working.** Vite and Next.js can only hot-swap a module that exports components and nothing else. A stray constant or hook export forces a full reload and loses component state.

## What it checks

The rule only applies to files that export a component. A component is a function declaration whose name starts with an uppercase letter. An exported component is one exported directly (`export function`, `export default function`, `export { X }`, `export default X`), or a wrapper call in an exported variable: `Object.assign(…)`, `memo(…)`, `forwardRef(…)` or `lazy(…)`, bare or as `React.…`.

In such a file:

- **A second exported component** is an error. Exporting the same component twice (`export function Button` plus `export default Button`) counts once.
- **Any other runtime export** is an error: constants, hooks, classes, contexts, re-exports, and PascalCase values that are not components (`export const ButtonSchema = z.object(…)`).
- **Type-only exports** are allowed: `export interface`, `export type`, `export type { X }` and inline `type` specifiers.
- **Private components** (not exported) are allowed.

## Compound components

Parts of a compound component are private functions attached to the root with `Object.assign`, so the file still has one export:

```tsx
import * as React from "react";

interface Props {
  readonly children: React.ReactNode;
}

interface ListProps {
  readonly children: React.ReactNode;
}

interface PanelProps {
  readonly children: React.ReactNode;
}

function TabsRoot({ children }: Props): React.JSX.Element {
  return <div role="tablist">{children}</div>;
}

function List({ children }: ListProps): React.JSX.Element {
  return <ul>{children}</ul>;
}

function Panel({ children }: PanelProps): React.JSX.Element {
  return <section>{children}</section>;
}

export const Tabs = Object.assign(TabsRoot, { List, Panel });
```

```tsx
<Tabs>
  <Tabs.List>…</Tabs.List>
  <Tabs.Panel>…</Tabs.Panel>
</Tabs>
```

## Examples

Incorrect:

```tsx
export function Button() {}
export function IconButton() {} // second exported component
```

```tsx
export const SIZES = ["sm", "md", "lg"]; // runtime export beside a component
export function useButton() {} // hook export beside a component

export function Button() {}
```

Correct:

```tsx
export interface Props {
  readonly size: Size;
}

export type Size = "sm" | "md" | "lg";

function Icon() {}

export function Button({ size }: Props) {}
```

```tsx
// No component exported: the rule does not apply.
export const SIZES = ["sm", "md", "lg"];
export function useButton() {}
```

## Implementation

- Rule: [`src/eslint-plugin/rules/one-component-per-file.js`](../../src/eslint-plugin/rules/one-component-per-file.js)
- Component detection: [`src/eslint-plugin/utils/components.js`](../../src/eslint-plugin/utils/components.js)
- Tests: [`tests/rules/one-component-per-file.test.js`](../../tests/rules/one-component-per-file.test.js)
