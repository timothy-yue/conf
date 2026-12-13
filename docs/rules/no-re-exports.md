# `conf/no-re-exports`

Disallows re-exporting other modules. There are no barrel files: every import names the module that defines what it imports.

- **Enabled by**: the `base` config, for TypeScript files, as an error
- **Fixable**: no
- **Options**: none
- **oxlint**: runs in oxlint through the `conf` JS plugin

## Why

A barrel (`components/index.ts` re-exporting every component) makes one import pull in a whole folder. That slows dev-server cold starts and test runs, defeats tree-shaking in some setups, and makes import cycles easy to create and hard to see. Importing from the defining file keeps the dependency graph honest.

## What it checks

- `export * from "./a"` and `export * as a from "./a"`
- `export { a } from "./a"`, `export { default } from "./a"`, `export type { A } from "./a"` and `export type * from "./a"`
- Re-exporting an imported binding through a local specifier:

  ```ts
  import { a } from "./a";
  export { a };
  ```

  The rule follows the name through scope analysis, so it catches renamed (`export { a as b }`), default and namespace imports too.

Exporting declarations and locals is unaffected.

## Examples

Incorrect:

```ts
// components/index.ts
export * from "./button";
export { Card } from "./card";
export type { CardProps } from "./card";
```

```ts
import { formatPrice } from "./format-price";

export { formatPrice };
```

Correct:

```ts
import { Button } from "@/components/button";
import { Card } from "@/components/card";
```

```ts
export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
```

## Turning it off

A published package needs one public entry point that re-exports its API. Turn the rule off for that file only:

```js
{
  files: ["src/index.ts"],
  rules: { "conf/no-re-exports": "off" },
}
```

## Implementation

- Rule: [`src/eslint-plugin/rules/no-re-exports.js`](../../src/eslint-plugin/rules/no-re-exports.js)
- Tests: [`tests/rules/no-re-exports.test.js`](../../tests/rules/no-re-exports.test.js)
