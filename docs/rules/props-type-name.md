# `conf/props-type-name`

Requires a component's props to be typed by a named type: `Props` for the file's exported component, `<ComponentName>Props` for any other component.

- **Enabled by**: the `react` config, as an error
- **Fixable**: no
- **Options**: none
- **oxlint**: runs in oxlint through the `conf` JS plugin

## Why

One component per file (see [`one-component-per-file`](one-component-per-file.md)) means the name `Props` is never ambiguous: in `button.tsx`, `Props` is the button's props. Every component file reads the same way, and the props type is always a named interface that can be exported, extended and shown in editor hovers, never an inline object type.

Private components in the same file, such as the parts of a compound component, can't also be called `Props`, so they take their own name as a prefix.

## What it checks

A component is a function declaration whose name starts with an uppercase letter. For each component whose first parameter has a type annotation:

- If the component is **exported**, the annotation must be `Props` (or `Props<T>`).
- Otherwise it must be `<ComponentName>Props`, e.g. `IconProps` for `function Icon`.

A component counts as exported when it is exported directly (`export function`, `export default function`, `export { X }`, `export default X`), or is the root of `Object.assign(…)`, `memo(…)`, `forwardRef(…)` or `lazy(…)` (bare or as `React.…`) in an exported variable.

Inline object types are reported with a message to declare `interface Props` instead. Intersections, unions, utility types (`Readonly<Props>`) and qualified names (`Ui.Props`) are reported too.

Components without parameters, and parameters without a type annotation, are ignored.

## Examples

Incorrect:

```tsx
export function Button({ label }: { label: string }) {}
```

```tsx
interface ButtonProps {
  readonly label: string;
}

export function Button({ label }: ButtonProps) {}
```

```tsx
function Icon({ name }: Props) {} // private: must be IconProps

export function Button({ label }: Props) {}
```

Correct:

```tsx
interface Props {
  readonly label: string;
}

export function Button({ label }: Props) {}
```

```tsx
interface Props {
  readonly children: React.ReactNode;
}

interface ListProps {
  readonly children: React.ReactNode;
}

function TabsRoot({ children }: Props) {}
function List({ children }: ListProps) {}

export const Tabs = Object.assign(TabsRoot, { List });
```

```tsx
export function List<T>({ items }: Props<T>) {}
```

## Implementation

- Rule: [`src/eslint-plugin/rules/props-type-name.js`](../../src/eslint-plugin/rules/props-type-name.js)
- Component detection: [`src/eslint-plugin/utils/components.js`](../../src/eslint-plugin/utils/components.js)
- Tests: [`tests/rules/props-type-name.test.js`](../../tests/rules/props-type-name.test.js)
