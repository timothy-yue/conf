# `conf/destructure-props`

Requires components to destructure their props in the function signature.

- **Enabled by**: the `react` config, as an error
- **Fixable**: no
- **Options**: none
- **oxlint**: runs in oxlint through the `conf` JS plugin

## Why

The signature then lists every prop the component uses, defaults included, in one place. Reading the first line of a component tells you its inputs, and an unused prop shows up as an unused variable.

## What it checks

A component is a function declaration whose name starts with an uppercase letter. Its first parameter, if it has one, must be an object pattern, optionally with a default value (`{ … }: Props = {}`).

Only the first parameter is checked, so the `ref` parameter of a `forwardRef` render function is left alone. Components without parameters are ignored. Hooks and other functions whose names start with a lowercase letter are not components.

## Examples

Incorrect:

```tsx
export function Button(props: Props) {
  return <button>{props.label}</button>;
}
```

```tsx
export function Button(props: Props = {}) {}
```

Correct:

```tsx
export function Button({ label, size = "md" }: Props) {
  return <button data-size={size}>{label}</button>;
}
```

```tsx
export function Button({ label, ...rest }: Props) {}
```

```tsx
function Input({ label }: Props, ref: React.Ref<HTMLInputElement>) {}
```

## Implementation

- Rule: [`src/eslint-plugin/rules/destructure-props.js`](../../src/eslint-plugin/rules/destructure-props.js)
- Component detection: [`src/eslint-plugin/utils/components.js`](../../src/eslint-plugin/utils/components.js)
- Tests: [`tests/rules/destructure-props.test.js`](../../tests/rules/destructure-props.test.js)
