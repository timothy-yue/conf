# `conf/filename-case`

Requires file names to be kebab-case: `user-card.tsx`, `use-debounce.ts`, `format-price.ts`.

- **Enabled by**: the `base` config, for TypeScript files, as an error
- **Fixable**: no (a rename is not an edit ESLint can make); the message suggests the new name
- **Options**: `{ ignore?: string[] }`, regular expression sources matched against the file's base name
- **oxlint**: runs in oxlint through the `conf` JS plugin

## Why

One rule for every file, whatever it contains, so nobody has to decide whether a file is "a component". It also avoids the case-only renames (`Button.tsx` → `button.tsx`) that git on a case-insensitive file system, the macOS default, gets wrong.

## What it checks

The base name is split into dot-separated segments (`button.test.tsx` → `button`, `test`, `tsx`), and each segment must be one of:

| Form                               | Examples                                       | For                                       |
| ---------------------------------- | ---------------------------------------------- | ----------------------------------------- |
| kebab-case                         | `button`, `user-card`, `v2-client`, `404`      | everything                                |
| `_`, `__` or `+` then kebab-case   | `_app`, `_document`, `__root`, `+page`         | Next.js pages, TanStack Router, SvelteKit |
| `$` then kebab- or camelCase       | `$postId`, `$post-id`, `$`                     | route parameters (TanStack, Remix)        |
| bracketed, kebab- or camelCase     | `[id]`, `[userId]`, `[...slug]`, `[[...slug]]` | Next.js dynamic segments                  |
| parenthesised, kebab- or camelCase | `(marketing)`                                  | route groups                              |

Dotfiles such as `.eslintrc.js` are checked from their second segment on.

The rule looks only at the file's own name, not at its directories.

## Examples

Incorrect, with the suggested name:

| File              | Suggested         |
| ----------------- | ----------------- |
| `UserCard.tsx`    | `user-card.tsx`   |
| `useDebounce.ts`  | `use-debounce.ts` |
| `API.ts`          | `api.ts`          |
| `APIClient.ts`    | `api-client.ts`   |
| `user_card.tsx`   | `user-card.tsx`   |
| `Button.test.tsx` | `button.test.tsx` |

Correct:

```
button.tsx
user-card.tsx
use-debounce.ts
button.test.tsx
vite.config.ts
next-env.d.ts
app/blog/[slug]/page.tsx
routes/posts.$postId.tsx
```

## Ignoring files

Files whose names a tool or framework dictates can be ignored by pattern:

```js
{
  rules: {
    "conf/filename-case": ["error", { ignore: ["^README", "^CHANGELOG"] }],
  },
}
```

Or turned off for a folder:

```js
{
  files: ["src/generated/**"],
  rules: { "conf/filename-case": "off" },
}
```

## Implementation

- Rule: [`src/eslint-plugin/rules/filename-case.js`](../../src/eslint-plugin/rules/filename-case.js)
- Tests: [`tests/rules/filename-case.test.js`](../../tests/rules/filename-case.test.js)
