# `conf/jsx-boolean-shorthand`

Requires a boolean JSX prop that is set to `true` to use the shorthand form: `<Button disabled />`, not `<Button disabled={true} />`.

- **Enabled by**: the `react` config, as an error
- **Fixable**: yes, `eslint --fix` removes `={true}`
- **Options**: none
- **oxlint**: replaced by oxlint's native `react/jsx-boolean-value` (see [oxlint](#oxlint))

## Why

The shorthand mirrors HTML (`<button disabled>`) and is how JSX is written almost everywhere. Holding to one form keeps diffs and searches consistent.

It is a custom rule because `eslint-plugin-react`, which has `jsx-boolean-value`, does not support ESLint 10, and `@eslint-react` has no equivalent.

## What it checks

Only the literal `true` inside braces. Everything else is left alone:

- `={false}`, which has no shorthand
- Strings, including `="true"` and `={"true"}`, which are not booleans
- Any other expression, such as `={isSaving}`

## Examples

Incorrect:

```tsx
<Button disabled={true} />
<input type="checkbox" checked={true} readOnly={true} />
```

Correct:

```tsx
<Button disabled />
<Button disabled={false} />
<Button disabled={isSaving} />
```

## The fix

The fix deletes `={true}` and keeps the prop name, including namespaced names such as `xlink:show`. It is skipped when the braces contain a comment, which the fix would drop.

## oxlint

Under oxlint, the shared oxlint config uses oxlint's native `react/jsx-boolean-value` instead of this rule. It enforces the same thing and runs in Rust.

## Implementation

- Rule: [`src/eslint-plugin/rules/jsx-boolean-shorthand.js`](../../src/eslint-plugin/rules/jsx-boolean-shorthand.js)
- Tests: [`tests/rules/jsx-boolean-shorthand.test.js`](../../tests/rules/jsx-boolean-shorthand.test.js)
