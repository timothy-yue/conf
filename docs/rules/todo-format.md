# `conf/todo-format`

Requires `TODO` and `FIXME` comments to name an owner or an issue.

- **Enabled by**: the `base` config, for all source files, as an error
- **Fixable**: no
- **Options**: none
- **oxlint**: runs in oxlint through the `conf` JS plugin

## Why

A `TODO` with no owner and no issue is a note nobody will act on. Naming one makes the comment findable from the tracker, or gives a person to ask.

## What it checks

Every line of every comment (each line of a block comment, with the leading `*` stripped) that either:

- starts with `todo` or `fixme` as a word, in any case, or
- contains `TODO` or `FIXME` in capitals, as a word,

must match:

```
TODO(<owner or issue>): <description>
FIXME(<owner or issue>): <description>
```

where the owner or issue is one of:

| Form         | Example                                                   |
| ------------ | --------------------------------------------------------- |
| Issue number | `TODO(#123): …`                                           |
| Tracker key  | `TODO(PROJ-42): …`                                        |
| Person       | `FIXME(alice): …`, `TODO(@alice): …`, `TODO(jane.doe): …` |

JSDoc `@todo` tags are left alone. Words that only start with "todo", such as "todos", and a lowercase "todo" in the middle of a sentence are not task comments.

## Examples

Incorrect:

```ts
// TODO fix this
// todo: fix this
// TODO: handle retries
// FIXME(): flaky
// TODO(#12):no space
```

Correct:

```ts
// TODO(#482): drop after the v2 API ships.
// TODO(PROJ-42): handle retries.
// FIXME(alice): flaky on Safari.

/**
 * Formats a price.
 * TODO(#9): support more currencies.
 */
```

## Turning it off

```js
{
  files: ["scripts/**"],
  rules: { "conf/todo-format": "off" },
}
```

## Implementation

- Rule: [`src/eslint-plugin/rules/todo-format.js`](../../src/eslint-plugin/rules/todo-format.js)
- Tests: [`tests/rules/todo-format.test.js`](../../tests/rules/todo-format.test.js)
