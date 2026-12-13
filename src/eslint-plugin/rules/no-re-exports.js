/**
 * @import { Rule, Scope } from "eslint"
 * @import { ExportSpecifier } from "estree"
 */

/**
 * Finds the variable a name resolves to, starting at the module scope.
 *
 * @param {Scope.Scope} scope
 * @param {string} name
 * @returns {Scope.Variable | undefined}
 */
function findVariable(scope, name) {
  /** @type {Scope.Scope | null} */
  let current = scope;

  while (current) {
    const variable = current.set.get(name);

    if (variable) {
      return variable;
    }

    current = current.upper;
  }

  return undefined;
}

/**
 * The local name of an export specifier, which may be a string literal in
 * `export { "a-b" as c }`; only identifiers can refer to a binding.
 *
 * @param {ExportSpecifier} specifier
 */
function localName(specifier) {
  return specifier.local.type === "Identifier" ? specifier.local.name : undefined;
}

/** @type {Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow re-exporting other modules (barrel files)",
    },
    schema: [],
    messages: {
      reExport:
        'Do not re-export from "{{source}}". Import from the defining module instead; a package\'s public entry point can turn this rule off with a file override.',
      reExportImport:
        "Do not re-export the imported binding `{{name}}`. Import it from the module that defines it instead; a package's public entry point can turn this rule off with a file override.",
    },
  },

  create(context) {
    const { sourceCode } = context;

    return {
      ExportAllDeclaration(node) {
        context.report({
          node,
          messageId: "reExport",
          data: { source: String(node.source.value) },
        });
      },

      ExportNamedDeclaration(node) {
        if (node.source) {
          context.report({
            node,
            messageId: "reExport",
            data: { source: String(node.source.value) },
          });

          return;
        }

        if (node.declaration || node.specifiers.length === 0) {
          return;
        }

        const scope = sourceCode.getScope(node);

        for (const specifier of node.specifiers) {
          const name = localName(specifier);

          if (name === undefined) {
            continue;
          }

          const variable = findVariable(scope, name);
          const isImport = variable?.defs.some((def) => def.type === "ImportBinding") ?? false;

          if (isImport) {
            context.report({ node: specifier, messageId: "reExportImport", data: { name } });
          }
        }
      },
    };
  },
};

export default rule;
