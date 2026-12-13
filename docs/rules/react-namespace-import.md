# `conf/react-namespace-import`

Requires React's runtime values to come through `import * as React from "react"`, so code reads `React.useState`, `React.memo` and `<React.Fragment>`.

- **Enabled by**: the `react` config, as an error
- **Fixable**: yes, `eslint --fix` rewrites the import and every reference, when it is safe to (see [The fix](#the-fix))
- **Options**: none
- **oxlint**: runs in oxlint through the `conf` JS plugin, fix included (see [oxlint](#oxlint))

## Why

One import style for React makes every React module look the same, and `React.` marks each hook and API at the point of use. It pairs with [`conf/react-import-first`](react-import-first.md), which keeps that import at the top of the file.

Types are exempt: `import type { ReactNode } from "react"` is fine, because type imports are erased and say nothing about runtime usage.

## What it checks

For imports from exactly `"react"`, it reports:

- **A default import**: `import React from "react"`, including the `import React, { useState } from "react"` form.
- **Named value imports**: each specifier in `import { useState, useEffect } from "react"`.
- **A namespace import under another name**: `import * as R from "react"`.

It allows:

- `import * as React from "react"`
- `import type { ReactNode } from "react"` and `import type * as React from "react"`
- Inline type specifiers, `import { type ReactNode } from "react"`
- Imports from other packages, such as `react-dom`, and re-exports (`export { useState } from "react"`)

## Examples

Incorrect:

```tsx
import { useState } from "react";

const [count, setCount] = useState(0);
```

```tsx
import React from "react";
```

```tsx
import * as R from "react";
```

Correct:

```tsx
import * as React from "react";

import type { ReactNode } from "react";

const [count, setCount] = React.useState(0);
```

## The fix

- A default import becomes `import * as React from "react"`. If it was named something other than `React`, its references are renamed.
- Named value specifiers are removed and each reference is rewritten through the namespace, using the imported name, so an aliased `useState as useLocal` becomes `React.useState`:
  - `useState(0)` becomes `React.useState(0)`
  - `{ useState }` becomes `{ useState: React.useState }`
  - `<Fragment>…</Fragment>` becomes `<React.Fragment>…</React.Fragment>`
  - `typeof useState` becomes `typeof React.useState`, and a value import used as a type, such as `FC`, becomes `React.FC`
- If the file has no namespace import yet, the declaration is replaced by one. Inline type specifiers it held stay behind in their own `import { type … } from "react"`. Otherwise, the declaration is dropped.

The rule still reports, but does not fix, when:

- A reference sits in an export specifier (`export { useState }`), which cannot hold `React.useState`.
- Another binding named `React`, such as a parameter, a local variable or a type, is visible where a reference would be rewritten.
- The namespace import is named something other than `React`. Renaming it is left to you.
- The declaration contains a comment, which the fix would drop.

When several declarations from `"react"` need fixing, one pass fixes the first and the next pass finishes the rest. `eslint --fix` runs these passes on its own.

## oxlint

The rule runs in oxlint through the `conf` JS plugin, with the same behaviour and fix. oxlint applies one fix pass per run.

## Implementation

- Rule: [`src/eslint-plugin/rules/react-namespace-import.js`](../../src/eslint-plugin/rules/react-namespace-import.js)
- Tests: [`tests/rules/react-namespace-import.test.js`](../../tests/rules/react-namespace-import.test.js)
