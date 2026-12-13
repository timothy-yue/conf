# Style guide

The coding style these configs enforce, one decision at a time, with the rule that enforces it. Everything here is an error in `pnpm lint`; nothing is a warning.

The style is for TypeScript and React. Where a decision applies to plain JavaScript too, the section says so.

- [TypeScript](#typescript)
- [React](#react)
- [JSX](#jsx)
- [Modules and files](#modules-and-files)
- [Spacing and readability](#spacing-and-readability)
- [Comments](#comments)
- [Formatting](#formatting)
- [Tailwind](#tailwind)
- [Not enforced](#not-enforced)

## TypeScript

### Exported functions declare their return type

The return type is part of a module's contract. Inside a module, inference is fine.

```ts
// ✗
export function total(items: Item[]) {
  return items.reduce((sum, item) => sum + item.price, 0);
}

// ✓
export function total(items: Item[]): number {
  return items.reduce((sum, item) => sum + item.price, 0);
}
```

Rule: `@typescript-eslint/explicit-module-boundary-types`.

### Named functions are declarations

`function f() {}`, never `const f = () => {}`, in every scope, components included. Callbacks are arrow functions.

```ts
// ✗
const formatPrice = (cents: number): string => `$${cents / 100}`;

// ✓
function formatPrice(cents: number): string {
  return `$${cents / 100}`;
}

items.map((item) => item.id);
```

Rules: `func-style` (declaration), `prefer-arrow-callback`.

### Object shapes are interfaces

```ts
// ✓
interface User {
  readonly id: string;
  readonly name: string;
}

// Unions and other type expressions stay `type`.
type Status = "idle" | "loading" | "done";
```

Rule: `@typescript-eslint/consistent-type-definitions` (from `stylisticTypeChecked`).

### Names

| Kind                                           | Case                                  | Example                                |
| ---------------------------------------------- | ------------------------------------- | -------------------------------------- |
| Variables, parameters, functions               | camelCase                             | `userCount`, `fetchUser`               |
| Components, and values that act like types     | PascalCase                            | `Button`, `UserSchema`                 |
| Module-level constants                         | UPPER_CASE also allowed               | `MAX_RETRIES`                          |
| Types, interfaces                              | PascalCase, no `I` or `T` prefix      | `User`, not `IUser` or `TUser`         |
| Boolean variables and parameters               | A question prefix, then PascalCase    | `isOpen`, `hasItems`, `shouldRetry`    |
| Destructured booleans, properties, enum values | Free                                  | `{ disabled }`, `headers["X-Request"]` |
| Unused bindings                                | Free, with a leading `_` to mark them | `_event`                               |

The boolean prefixes are `is`, `has`, `should`, `can`, `did` and `will`.

```ts
// ✗
const open = items.length > 0;
function load(force: boolean): void {}

// ✓
const isOpen = items.length > 0;
function load(shouldForce: boolean): void {}

// ✓ A destructured prop keeps the name its API gave it, matching the DOM.
function Button({ disabled }: Props): React.JSX.Element {}
```

Rule: `@typescript-eslint/naming-convention`.

### Conditions are booleans

A string or a number is not a condition: `0` and `""` are falsy and are usually valid values. Compare explicitly. A nullable object or a nullable boolean may be tested directly.

```ts
// ✗
if (items.length) {
  render(items);
}

// ✓
if (items.length > 0) {
  render(items);
}

// ✓ `user` is `User | undefined`, `isOpen` is `boolean | undefined`.
if (user && isOpen) {
  greet(user.name);
}
```

Rule: `@typescript-eslint/strict-boolean-expressions`, with `allowNullableObject` and `allowNullableBoolean`.

### No type assertions, except `as const`

`as` tells the compiler to stop checking. Annotate, narrow, or validate instead.

```ts
// ✗
const user = data as User;
const config = {} as Config;

// ✓
const user: User = parseUser(data);
const SIZES = ["sm", "md", "lg"] as const;
```

Rule: `@typescript-eslint/consistent-type-assertions` (`assertionStyle: "never"`). Non-null assertions (`value!`) are banned by `strictTypeChecked` too.

### Types are imported as types

`import type`, as a separate statement, so `verbatimModuleSyntax` never leaves a runtime import behind.

```ts
import * as React from "react";
import type { ReactNode } from "react";
```

Rules: `@typescript-eslint/consistent-type-imports`, `consistent-type-exports`, `no-import-type-side-effects`.

### The rest of the baseline

typescript-eslint's `strictTypeChecked` and `stylisticTypeChecked` presets, plus exhaustive `switch` over unions, `string[]` for simple arrays and `Array<A | B>` for the rest, property-style method signatures, `prefer-readonly` for private members, and `promise-function-async`. The full list is in [eslint.md](eslint.md#base).

## React

### React is a namespace, imported first

```tsx
// ✗
import { useState } from "react";
import React from "react";

// ✓
import * as React from "react";
import type { ReactNode } from "react";

function Counter(): React.JSX.Element {
  const [count, setCount] = React.useState(0);
}
```

Named `import type` from `"react"` is still allowed. Directives (`"use client"`) and comments may sit above the import; nothing else may.

Rules: [`conf/react-namespace-import`](rules/react-namespace-import.md) and [`conf/react-import-first`](rules/react-import-first.md). Both fix automatically.

### Props are destructured in the signature, from an interface called `Props`

```tsx
// ✗
export function Button(props: { label: string }) {
  return <button>{props.label}</button>;
}

// ✓
interface Props {
  readonly label: string;
}

export function Button({ label }: Props): React.JSX.Element {
  return <button>{label}</button>;
}
```

A file's exported component takes `Props`. Any other component in the file (a private helper, a compound part) takes `<Name>Props`, such as `PanelProps` for `function Panel`.

Rules: [`conf/destructure-props`](rules/destructure-props.md), [`conf/props-type-name`](rules/props-type-name.md).

### One exported component per file

A file exports one component, and otherwise only types. Private components are fine. A compound component is one export with its parts attached as statics:

```tsx
interface Props {
  readonly children: ReactNode;
}

interface PanelProps {
  readonly children: ReactNode;
}

function TabsRoot({ children }: Props): React.JSX.Element {
  return <section>{children}</section>;
}

function Panel({ children }: PanelProps): React.JSX.Element {
  return <div role="tabpanel">{children}</div>;
}

export const Tabs = Object.assign(TabsRoot, { Panel });
```

A hook, constant or context lives in its own file. This also keeps Vite's and Next's fast refresh working, since they can only hot-swap a module that exports nothing but components.

Rule: [`conf/one-component-per-file`](rules/one-component-per-file.md).

### Hooks and the React Compiler

`eslint-plugin-react-hooks`' `recommended-latest` preset: the rules of hooks, exhaustive dependencies, and the React Compiler's rules of React (purity, immutability, refs, no `setState` in render or effects, and the rest). Every rule is an error.

### `&&` is fine for conditional rendering

```tsx
return <main>{isOpen && <Dialog />}</main>;
```

The `strict-boolean-expressions` rule above already keeps `{count && <Badge />}` from rendering a stray `0`.

## JSX

| Decision                             | ✗                                         | ✓                          | Rule                                                           |
| ------------------------------------ | ----------------------------------------- | -------------------------- | -------------------------------------------------------------- |
| Boolean props use the shorthand      | `<Input disabled={true} />`               | `<Input disabled />`       | [`conf/jsx-boolean-shorthand`](rules/jsx-boolean-shorthand.md) |
| No braces around string literals     | `<a href={"/home"}>{"Home"}</a>`          | `<a href="/home">Home</a>` | `@stylistic/jsx-curly-brace-presence`                          |
| Elements without children self-close | `<div></div>`                             | `<div />`                  | `@stylistic/jsx-self-closing-comp`                             |
| No array index as `key`              | `items.map((item, i) => <Row key={i} />)` | `<Row key={item.id} />`    | `@eslint-react/no-array-index-key`                             |

JSX passed as a prop is always wrapped in braces: `icon={<Star />}`.

Fragment style (`<>` or `<React.Fragment>`) is not enforced.

## Modules and files

### File names are kebab-case

`user-card.tsx`, `use-debounce.ts`, `api-client.ts`. Framework conventions such as `_app`, `+page`, `$postId`, `[slug]` and `(marketing)` are allowed. The rule applies to TypeScript files.

Rule: [`conf/filename-case`](rules/filename-case.md).

### Named exports only

```ts
// ✗
export default function Button() {}

// ✓
export function Button() {}
```

Files that a framework or tool loads by their default export are exempt: `*.config.*`, `*.stories.*`, Next.js `app/` special files (`page`, `layout`, `loading`, `error`, `not-found`, metadata images and the rest), `pages/**`, and `middleware`, `proxy` and `instrumentation`. The list is `DEFAULT_EXPORT_FILES` in [`src/eslint/globs.js`](../src/eslint/globs.js).

Rule: `no-restricted-exports` (`import/no-default-export` under oxlint).

### No barrels

A module re-exports nothing. Import from the file that declares the thing.

```ts
// ✗ components/index.ts
export { Button } from "./button";
export * from "./card";

// ✓
import { Button } from "@/components/button";
```

Rule: [`conf/no-re-exports`](rules/no-re-exports.md).

### No `../`

Anything outside the current folder is imported through the `@/` alias. `./` is fine for siblings and children.

```ts
// ✗
import { formatPrice } from "../../lib/format";

// ✓
import { formatPrice } from "@/lib/format";
import { Row } from "./row";
```

The project defines the alias in `tsconfig.json` (`"paths": { "@/*": ["./src/*"] }`) and in its bundler.

Rule: [`conf/no-parent-imports`](rules/no-parent-imports.md).

### Imports are grouped

Groups separated by a blank line, sorted naturally and case-insensitively within each group:

1. React: `import * as React from "react"`, then `import type { … } from "react"` right below it.
2. Side-effect imports: `import "./polyfill"`.
3. Node built-ins: `node:path`.
4. Packages.
5. The `@/` alias.
6. Relative paths.
7. Styles: `import "./button.css"`.

A type import sits next to the value import from the same source, not in a separate types group. Names within one import are sorted too.

```tsx
import * as React from "react";
import type { ReactNode } from "react";

import path from "node:path";

import { clsx } from "clsx";
import type { ClassValue } from "clsx";

import { Button } from "@/components/button";

import { Row } from "./row";

import "./table.css";
```

Rules: `perfectionist/sort-imports`, `sort-imports` (names only). Both fix automatically.

### Dependency boundaries

Cycles, imports between `features/<name>/` folders, unused files and unused exports are caught by the static analysis tools rather than the linter. See [analysis.md](analysis.md).

## Spacing and readability

Prettier owns layout. ESLint adds blank lines where Prettier leaves the choice to you, so that a function body reads in paragraphs: declarations, then what happens, then the result.

| Blank line                                                                  | Rule part                     |
| --------------------------------------------------------------------------- | ----------------------------- |
| Before every `return`, unless it is first in its block                      | `* → return`                  |
| After a run of `const`/`let`/`var`/`using`; none required within it         | `declaration → *`             |
| Before and after a multi-line block (`if`, `for`, `try`, a nested function) | `multiline-block-like`        |
| After the directives and after the imports at the top of a file             | `directive → *`, `import → *` |

```ts
// ✗
function firstWords(sentence: string): string[] {
  const words = sentence.split(" ");
  const hasMore = words.length > MAX_WORDS;
  if (hasMore) {
    log("truncated");
  }
  return hasMore ? words.slice(0, MAX_WORDS) : words;
}

// ✓
function firstWords(sentence: string): string[] {
  const words = sentence.split(" ");
  const hasMore = words.length > MAX_WORDS;

  if (hasMore) {
    log("truncated");
  }

  return hasMore ? words.slice(0, MAX_WORDS) : words;
}
```

In a component this means hooks and derived values, a blank line, then the JSX `return`. Nothing else is required.

Rule: `@stylistic/padding-line-between-statements`. It fixes automatically.

Object members, interface members and JSX props are not sorted.

## Comments

Comments are sentences: a space after `//`, and a capital letter to start.

```ts
// ✗
//fetch the user
// fetch the user

// ✓
// Fetch the user.
```

Tool pragmas (`eslint-disable`, `oxlint-disable`, `prettier-ignore`, `istanbul`, `c8`, `v8`, `webpack…`, `@ts-…`) and URLs are exempt from the capital, and so is a comment line that directly follows another, which continues the same sentence. The capital is fixable. `///` triple-slash directives and `#region` markers are allowed.

`TODO` and `FIXME` name an owner or an issue:

```ts
// ✗
// TODO: handle retries

// ✓
// TODO(#123): handle retries.
// FIXME(alice): the cache never expires.
```

JSDoc is not required anywhere.

Rules: `@stylistic/spaced-comment`, `capitalized-comments`, [`conf/todo-format`](rules/todo-format.md).

## Formatting

Prettier, at its defaults apart from a print width of 100 and trailing commas everywhere. Objects keep the line breaks you wrote, JSX attributes wrap only when the tag is too long, ternaries use the standard layout, and binary operators stay at the end of the line. Details in [prettier.md](prettier.md).

## Tailwind

Class order is Prettier's job ([`prettier-plugin-tailwindcss`](prettier.md#tailwind)), including inside `clsx`, `cn`, `cva`, `cx`, `twJoin` and `twMerge`. ESLint reports classes that conflict (`p-2 p-4`) and classes written twice.

## Not enforced

Considered and left to judgment:

- `readonly` on props and interface members (the fixtures use it, nothing requires it). Private class members that are never reassigned are the exception: `prefer-readonly` requires it there.
- `null` versus `undefined`.
- Names of `useState` pairs and event handlers.
- Fragment style.
- Sorting object keys, interface members or JSX props.
- JSDoc.
- Size limits: file length, function length, complexity, nesting depth.
- Extra rule packs such as `unicorn`, `sonarjs` or `jsx-a11y`.
