/**
 * @import { Rule, Scope } from "eslint"
 * @import { ImportDeclaration, ImportSpecifier, Program } from "estree"
 */

/** @typedef {ImportDeclaration["specifiers"][number]} Specifier */
/** @typedef {{ range: [number, number], text: string }} Edit */

/**
 * Nodes this rule inspects through `parent` links can be JSX or TypeScript
 * nodes, which the ESTree types do not describe. This is the subset it reads.
 *
 * @typedef {object} LooseNode
 * @property {string} type
 * @property {[number, number]} range
 * @property {LooseNode} [parent]
 * @property {LooseNode} [key]
 * @property {LooseNode} [value]
 * @property {LooseNode} [name]
 * @property {LooseNode} [object]
 * @property {LooseNode | null} [closingElement]
 * @property {boolean} [shorthand]
 */

const SOURCE = "react";
const NAMESPACE = "React";

/**
 * `import type ...` declarations and `type` specifiers only exist in the
 * TypeScript AST, as `importKind`.
 *
 * @param {ImportDeclaration | Specifier} node
 */
function isTypeOnly(node) {
  return "importKind" in node && node.importKind === "type";
}

/**
 * @param {Program["body"][number]} node
 * @returns {node is ImportDeclaration}
 */
function isReactValueImport(node) {
  return node.type === "ImportDeclaration" && node.source.value === SOURCE && !isTypeOnly(node);
}

/** @param {Specifier} specifier */
function isProblem(specifier) {
  switch (specifier.type) {
    case "ImportDefaultSpecifier":
      return true;
    case "ImportNamespaceSpecifier":
      return specifier.local.name !== NAMESPACE;
    case "ImportSpecifier":
      return !isTypeOnly(specifier);
  }
}

/** @param {ImportSpecifier} specifier */
function importedName(specifier) {
  return specifier.imported.type === "Identifier" ? specifier.imported.name : undefined;
}

/**
 * @param {Scope.Scope | null} scope
 * @param {string} name
 */
function findVariable(scope, name) {
  for (let current = scope; current; current = current.upper) {
    const variable =
      current.set.get(name) ?? current.variables.find((candidate) => candidate.name === name);

    if (variable) {
      return variable;
    }
  }

  return undefined;
}

/**
 * Whether a variable named `React` visible at some point is one that the
 * rewritten code can safely refer to: none at all, an implicit global, the
 * namespace import, or a default import that the fix turns into one.
 *
 * @param {Scope.Variable | undefined} variable
 */
function isUsableReactBinding(variable) {
  if (!variable) {
    return true;
  }

  if (variable.defs.length === 0) {
    return variable.scope.type === "global";
  }

  return variable.defs.every((def) => {
    if (def.type !== "ImportBinding") {
      return false;
    }

    // Every ESTree node carries `parent` at lint time, in ESLint and oxlint alike.
    const declaration = /** @type {ImportDeclaration | undefined} */ (
      /** @type {unknown} */ (/** @type {LooseNode} */ (def.node).parent)
    );

    return (
      declaration !== undefined &&
      isReactValueImport(declaration) &&
      (def.node.type === "ImportNamespaceSpecifier" || def.node.type === "ImportDefaultSpecifier")
    );
  });
}

/**
 * When a reference is the name of a JSX opening element (`<Fragment>`), or the
 * root of a member name (`<R.Fragment>`), returns the matching identifier in
 * the closing element, which has to be rewritten the same way.
 *
 * @param {LooseNode} identifier
 * @returns {LooseNode | undefined}
 */
function closingPartner(identifier) {
  let path = 0;
  let node = identifier;

  while (node.parent?.type === "JSXMemberExpression" && node.parent.object === node) {
    node = node.parent;
    path += 1;
  }

  const opening = node.parent;

  if (opening?.type !== "JSXOpeningElement" || opening.name !== node) {
    return undefined;
  }

  let partner = opening.parent?.closingElement?.name;

  for (let depth = 0; depth < path && partner; depth += 1) {
    partner = partner.object;
  }

  return partner;
}

/**
 * Widens a removal to the whole line when the node is alone on it, so that
 * dropping an import does not leave a blank line behind.
 *
 * @param {string} text
 * @param {[number, number]} range
 * @returns {[number, number]}
 */
function lineRange(text, [start, end]) {
  let lineStart = start;

  while (lineStart > 0 && (text[lineStart - 1] === " " || text[lineStart - 1] === "\t")) {
    lineStart -= 1;
  }

  let lineEnd = end;

  while (text[lineEnd] === " " || text[lineEnd] === "\t") {
    lineEnd += 1;
  }

  if (lineStart > 0 && text[lineStart - 1] !== "\n") {
    return [start, end];
  }

  if (text.startsWith("\r\n", lineEnd)) {
    return [lineStart, lineEnd + 2];
  }

  if (text[lineEnd] === "\n" || lineEnd === text.length) {
    return [lineStart, Math.min(lineEnd + 1, text.length)];
  }

  return [start, end];
}

/** @type {Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: 'Require React runtime values to come through `import * as React from "react"`',
    },
    fixable: "code",
    schema: [],
    messages: {
      defaultImport:
        'Import React as a namespace (`import * as React from "react"`), not as a default import.',
      namedImport:
        'Use `React.{{name}}` through `import * as React from "react"` instead of importing `{{name}}` by name.',
      namespaceName: "Name the React namespace import `React`, not `{{name}}`.",
    },
  },

  create(context) {
    const { sourceCode } = context;

    /**
     * Reference rewrites for one declaration, or `undefined` when the fix
     * would not be safe.
     *
     * @param {ImportDeclaration} declaration
     * @returns {Edit[] | undefined}
     */
    function planReferences(declaration) {
      if (
        declaration.specifiers.some(
          (specifier) =>
            specifier.type === "ImportNamespaceSpecifier" && specifier.local.name !== NAMESPACE,
        )
      ) {
        return undefined;
      }

      if (sourceCode.getCommentsInside(declaration).length > 0) {
        return undefined;
      }

      if (!isUsableReactBinding(findVariable(sourceCode.getScope(declaration), NAMESPACE))) {
        return undefined;
      }

      const variables = sourceCode.getDeclaredVariables(declaration);
      /** @type {Map<string, Edit>} */
      const edits = new Map();

      for (const specifier of declaration.specifiers) {
        if (!isProblem(specifier)) {
          continue;
        }

        /** @type {string} */
        let replacement;

        if (specifier.type === "ImportSpecifier") {
          const name = importedName(specifier);

          if (name === undefined) {
            return undefined;
          }

          replacement = `${NAMESPACE}.${name}`;
        } else if (specifier.local.name === NAMESPACE) {
          // `import React from "react"`: references already read `React`.
          continue;
        } else {
          replacement = NAMESPACE;
        }

        const variable = variables.find((candidate) =>
          candidate.defs.some((def) => def.node === specifier),
        );

        for (const reference of variable?.references ?? []) {
          const node = /** @type {LooseNode} */ (/** @type {unknown} */ (reference.identifier));
          const { parent } = node;

          if (parent?.type === "ExportSpecifier") {
            return undefined;
          }

          if (!isUsableReactBinding(findVariable(reference.from, NAMESPACE))) {
            return undefined;
          }

          /** @type {Edit} */
          const edit =
            parent?.type === "Property" &&
            parent.shorthand === true &&
            (parent.value === node || parent.key === node)
              ? {
                  range: parent.range,
                  text: `${sourceCode.text.slice(...node.range)}: ${replacement}`,
                }
              : { range: node.range, text: replacement };

          edits.set(edit.range.join(":"), edit);

          const partner = closingPartner(node);

          if (partner) {
            edits.set(partner.range.join(":"), { range: partner.range, text: replacement });
          }
        }
      }

      return [...edits.values()];
    }

    /**
     * The text the declaration becomes: the namespace import if this
     * declaration provides it, plus any type specifiers it held.
     *
     * @param {ImportDeclaration} declaration
     * @param {boolean} providesNamespace
     */
    function replacementFor(declaration, providesNamespace) {
      const source = sourceCode.getText(declaration.source);
      const typeSpecifiers = declaration.specifiers.filter(
        (specifier) => specifier.type === "ImportSpecifier" && isTypeOnly(specifier),
      );

      /** @type {string[]} */
      const lines = [];

      if (providesNamespace) {
        lines.push(`import * as ${NAMESPACE} from ${source};`);
      }

      if (typeSpecifiers.length > 0) {
        const names = typeSpecifiers.map((specifier) => sourceCode.getText(specifier)).join(", ");

        lines.push(`import { ${names} } from ${source};`);
      }

      return lines.join("\n");
    }

    return {
      Program(program) {
        const declarations = program.body.filter(isReactValueImport);
        const offending = declarations.filter((declaration) =>
          declaration.specifiers.some(isProblem),
        );

        if (offending.length === 0) {
          return;
        }

        const hasNamespace = declarations.some((declaration) =>
          declaration.specifiers.some(
            (specifier) =>
              specifier.type === "ImportNamespaceSpecifier" && specifier.local.name === NAMESPACE,
          ),
        );

        const plans = new Map(
          offending.map((declaration) => [declaration, planReferences(declaration)]),
        );

        // Exactly one declaration turns into the namespace import when the file
        // has none: an existing `import React` if there is one, otherwise the
        // first declaration that can be fixed.
        /** @type {ImportDeclaration | undefined} */
        let provider;

        if (!hasNamespace) {
          const fixable = offending.filter((declaration) => plans.get(declaration));

          provider =
            fixable.find((declaration) =>
              declaration.specifiers.some(
                (specifier) =>
                  specifier.type === "ImportDefaultSpecifier" && specifier.local.name === NAMESPACE,
              ),
            ) ?? fixable[0];
        }

        for (const declaration of offending) {
          const edits = plans.get(declaration);
          const replacement = replacementFor(declaration, declaration === provider);
          let fixAttached = false;

          for (const specifier of declaration.specifiers.filter(isProblem)) {
            /** @type {Rule.ReportFixer | null} */
            let fix = null;

            if (edits && !fixAttached) {
              fixAttached = true;
              fix = (fixer) => [
                replacement === ""
                  ? fixer.removeRange(lineRange(sourceCode.text, declaration.range ?? [0, 0]))
                  : fixer.replaceText(declaration, replacement),
                ...edits.map((edit) => fixer.replaceTextRange(edit.range, edit.text)),
              ];
            }

            if (specifier.type === "ImportSpecifier") {
              context.report({
                node: specifier,
                messageId: "namedImport",
                data: { name: importedName(specifier) ?? sourceCode.getText(specifier.imported) },
                fix,
              });
            } else if (specifier.type === "ImportDefaultSpecifier") {
              context.report({ node: specifier, messageId: "defaultImport", fix });
            } else {
              context.report({
                node: specifier,
                messageId: "namespaceName",
                data: { name: specifier.local.name },
                fix,
              });
            }
          }
        }
      },
    };
  },
};

export default rule;
