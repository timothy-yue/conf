# `conf/no-parent-imports`

Disallows module specifiers that climb to a parent directory (`../`). Anything outside the current folder is imported through the project's path alias instead.

- **Enabled by**: the `base` config, for TypeScript files, as an error
- **Fixable**: no
- **Options**: `{ alias?: string }`, default `"@/"`. Used only in the error message.
- **oxlint**: runs in oxlint through the `conf` JS plugin

## Why

`../../lib/api` says where a file sits relative to another, which changes every time either one moves. `@/lib/api` says what the module is. Moving a file then never breaks distant imports, and import lines read the same in every file.

## What it checks

Every static module specifier that is exactly `..` or starts with `../`:

- `import … from "../a"`, including `import type` and side-effect imports
- `export … from "../a"` and `export * from "../a"`
- dynamic `import("../a")` with a string literal or a template without substitutions
- `import("../a").Type` in a type position
- `require("../a")`

Specifiers built at runtime, such as ``import(`../${name}`)``, are not checked.

## Examples

Incorrect:

```ts
import { api } from "../../lib/api";
import type { User } from "../types";
export * from "../shared";
const page = import("../pages/home");
```

Correct:

```ts
import { api } from "@/lib/api";
import type { User } from "@/types";
import { Icon } from "./icon";
import { Row } from "./table/row";
```

## Setting up the alias

The alias is the project's own. With TypeScript and most bundlers:

```jsonc
// tsconfig.json
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] },
  },
}
```

If the project uses another prefix, pass it so the message points at it:

```js
{
  rules: {
    "conf/no-parent-imports": ["error", { alias: "~/" }],
  },
}
```

## Turning it off

For files that legitimately reach upwards, such as test helpers outside `src` or scripts, add an override:

```js
{
  files: ["scripts/**"],
  rules: { "conf/no-parent-imports": "off" },
}
```

## Implementation

- Rule: [`src/eslint-plugin/rules/no-parent-imports.js`](../../src/eslint-plugin/rules/no-parent-imports.js)
- Tests: [`tests/rules/no-parent-imports.test.js`](../../tests/rules/no-parent-imports.test.js)
