import { describe, it } from "node:test";

import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../src/eslint-plugin/rules/react-namespace-import.js";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** @param {string} name */
function named(name) {
  return { messageId: "namedImport", data: { name } };
}

const defaultImport = { messageId: "defaultImport" };

/** @param {string[]} lines */
function code(...lines) {
  return lines.join("\n");
}

const valid = [
  {
    name: "namespace import",
    code: code('import * as React from "react";', "React.useState(0);"),
  },
  {
    name: "file without a React import",
    code: code('import { useState } from "preact/hooks";', "useState(0);"),
  },
  {
    name: "side-effect import",
    code: 'import "react";',
  },
  {
    name: "named import from another React package",
    code: 'import { createRoot } from "react-dom/client";',
  },
  {
    name: "re-export is not an import",
    code: 'export { useState } from "react";',
  },
  {
    name: "a parameter that shadows a removed name is not touched",
    code: code('import * as React from "react";', "function f(useState) { return useState; }"),
  },
];

const invalid = [
  {
    name: "named import is rewritten through the namespace",
    code: code('import { useState } from "react";', "const [a] = useState(0);"),
    output: code('import * as React from "react";', "const [a] = React.useState(0);"),
    errors: [named("useState")],
  },
  {
    name: "several named imports",
    code: code(
      'import { useEffect, useState } from "react";',
      "useState(0);",
      "useEffect(() => {}, []);",
    ),
    output: code(
      'import * as React from "react";',
      "React.useState(0);",
      "React.useEffect(() => {}, []);",
    ),
    errors: [named("useEffect"), named("useState")],
  },
  {
    name: "an alias is rewritten to the imported name",
    code: code('import { useState as useLocal } from "react";', "useLocal(0);"),
    output: code('import * as React from "react";', "React.useState(0);"),
    errors: [named("useState")],
  },
  {
    name: "default import becomes a namespace import",
    code: code('import React from "react";', "React.useState(0);"),
    output: code('import * as React from "react";', "React.useState(0);"),
    errors: [defaultImport],
  },
  {
    name: "a default import under another name is renamed",
    code: code('import R from "react";', "R.useState(0);"),
    output: code('import * as React from "react";', "React.useState(0);"),
    errors: [defaultImport],
  },
  {
    name: "default and named in one declaration",
    code: code('import React, { useState } from "react";', "useState(React.version);"),
    output: code('import * as React from "react";', "React.useState(React.version);"),
    errors: [defaultImport, named("useState")],
  },
  {
    name: "named import alongside an existing namespace import is dropped",
    code: code(
      'import * as React from "react";',
      'import { useState } from "react";',
      "useState(0);",
    ),
    output: code('import * as React from "react";', "React.useState(0);"),
    errors: [named("useState")],
  },
  {
    name: "dropping a declaration with Windows line endings",
    code: 'import * as React from "react";\r\nimport { useState } from "react";\r\nuseState(0);',
    output: 'import * as React from "react";\r\nReact.useState(0);',
    errors: [named("useState")],
  },
  {
    name: "two declarations: the first provides the namespace in the first pass",
    code: code(
      'import { useState } from "react";',
      'import { useEffect } from "react";',
      "useState(0);",
      "useEffect(() => {}, []);",
    ),
    output: code(
      'import * as React from "react";',
      'import { useEffect } from "react";',
      "React.useState(0);",
      "useEffect(() => {}, []);",
    ),
    errors: [named("useState"), named("useEffect")],
  },
  {
    name: "shorthand property keeps its key",
    code: code('import { useState } from "react";', "export const hooks = { useState };"),
    output: code(
      'import * as React from "react";',
      "export const hooks = { useState: React.useState };",
    ),
    errors: [named("useState")],
  },
  {
    name: "unused named import still becomes the namespace import",
    code: 'import { useState } from "react";',
    output: 'import * as React from "react";',
    errors: [named("useState")],
  },
  {
    name: "directive stays above the rewritten import",
    code: code('"use client";', 'import { useState } from "react";', "useState(0);"),
    output: code('"use client";', 'import * as React from "react";', "React.useState(0);"),
    errors: [named("useState")],
  },
  {
    name: "no fix when the name is re-exported",
    code: code('import { useState } from "react";', "export { useState };"),
    output: null,
    errors: [named("useState")],
  },
  {
    name: "no fix when a local React shadows the namespace at a reference",
    code: code(
      'import { useState } from "react";',
      "export function f(React) { return useState(React); }",
    ),
    output: null,
    errors: [named("useState")],
  },
  {
    name: "no fix when the module already declares another React",
    code: code('import { useState } from "react";', "const React = {};", "useState(React);"),
    output: null,
    errors: [named("useState")],
  },
  {
    name: "no fix when the declaration holds a comment",
    code: code('import { /* hooks */ useState } from "react";', "useState(0);"),
    output: null,
    errors: [named("useState")],
  },
  {
    name: "namespace import under another name is reported, not fixed",
    code: code('import * as R from "react";', "R.useState(0);"),
    output: null,
    errors: [{ messageId: "namespaceName", data: { name: "R" } }],
  },
];

/** Cases that need JSX, which both parsers below are configured for. */
const jsxInvalid = [
  {
    name: "JSX element name, opening and closing",
    code: code('import { Fragment } from "react";', "export const a = <Fragment><b /></Fragment>;"),
    output: code(
      'import * as React from "react";',
      "export const a = <React.Fragment><b /></React.Fragment>;",
    ),
    errors: [named("Fragment")],
  },
  {
    name: "self-closing JSX element",
    code: code('import { Suspense } from "react";', "export const a = <Suspense />;"),
    output: code('import * as React from "react";', "export const a = <React.Suspense />;"),
    errors: [named("Suspense")],
  },
  {
    name: "JSX member name through a renamed default import",
    code: code('import R from "react";', "export const a = <R.Fragment>x</R.Fragment>;"),
    output: code(
      'import * as React from "react";',
      "export const a = <React.Fragment>x</React.Fragment>;",
    ),
    errors: [defaultImport],
  },
];

describe("react-namespace-import", () => {
  describe("default parser", () => {
    new RuleTester({
      languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    }).run("react-namespace-import", rule, { valid, invalid: [...invalid, ...jsxInvalid] });
  });

  describe("typescript parser", () => {
    const ruleTester = new RuleTester({
      languageOptions: {
        parser: tseslint.parser,
        parserOptions: { ecmaFeatures: { jsx: true } },
      },
    });

    ruleTester.run("react-namespace-import", rule, {
      valid: [
        ...valid,
        { name: "type-only named import", code: 'import type { ReactNode } from "react";' },
        { name: "type-only namespace import", code: 'import type * as React from "react";' },
        { name: "inline type specifier", code: 'import { type ReactNode } from "react";' },
        {
          name: "namespace import with a separate type import",
          code: code('import * as React from "react";', 'import type { FC } from "react";'),
        },
      ],
      invalid: [
        ...invalid,
        ...jsxInvalid,
        {
          name: "inline type specifiers are kept",
          code: code(
            'import { type ReactNode, useState } from "react";',
            "useState(0);",
            "export type N = ReactNode;",
          ),
          output: code(
            'import * as React from "react";',
            'import { type ReactNode } from "react";',
            "React.useState(0);",
            "export type N = ReactNode;",
          ),
          errors: [named("useState")],
        },
        {
          name: "typeof in a type position",
          code: code('import { useState } from "react";', "export type S = typeof useState;"),
          output: code('import * as React from "react";', "export type S = typeof React.useState;"),
          errors: [named("useState")],
        },
        {
          name: "value import used as a type",
          code: code('import { FC } from "react";', "export const A: FC = () => null;"),
          output: code('import * as React from "react";', "export const A: React.FC = () => null;"),
          errors: [named("FC")],
        },
        {
          name: "no fix when only a type-only React namespace exists",
          code: code(
            'import type * as React from "react";',
            'import { useState } from "react";',
            "useState(0);",
          ),
          output: null,
          errors: [named("useState")],
        },
        {
          name: "no fix when a type named React exists",
          code: code('import { useState } from "react";', "type React = string;", "useState(0);"),
          output: null,
          errors: [named("useState")],
        },
      ],
    });
  });
});
