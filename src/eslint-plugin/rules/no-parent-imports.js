/**
 * @import { Rule } from "eslint"
 * @import { Node } from "estree"
 */

const PARENT = /^\.\.(?:\/|$)/;

/**
 * @param {unknown} value
 * @returns {value is Node}
 */
function isNode(value) {
  return typeof value === "object" && value !== null && "type" in value;
}

/**
 * The string value of a module specifier node, when it is static.
 *
 * @param {unknown} node
 * @returns {string | undefined}
 */
function staticSpecifier(node) {
  if (!isNode(node)) {
    return undefined;
  }

  if (node.type === "Literal") {
    return typeof node.value === "string" ? node.value : undefined;
  }

  if (node.type === "TemplateLiteral" && node.expressions.length === 0) {
    return node.quasis[0]?.value.cooked ?? undefined;
  }

  return undefined;
}

/** @type {Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow imports that climb to a parent directory (`../`)",
    },
    schema: [
      {
        type: "object",
        properties: {
          alias: { type: "string" },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      parentImport:
        'Import "{{specifier}}" reaches into a parent directory. Use the `{{alias}}` alias for anything outside this folder, or a `./` path for siblings and children.',
    },
  },

  create(context) {
    /** @type {{ alias?: string }} */
    const options = context.options[0] ?? {};
    const alias = options.alias ?? "@/";

    /**
     * @param {Node} reportNode
     * @param {unknown} sourceNode
     */
    function check(reportNode, sourceNode) {
      const specifier = staticSpecifier(sourceNode);

      if (specifier === undefined || !PARENT.test(specifier)) {
        return;
      }

      context.report({
        node: reportNode,
        messageId: "parentImport",
        data: { specifier, alias },
      });
    }

    return {
      ImportDeclaration(node) {
        check(node.source, node.source);
      },
      ExportNamedDeclaration(node) {
        if (node.source) {
          check(node.source, node.source);
        }
      },
      ExportAllDeclaration(node) {
        check(node.source, node.source);
      },
      ImportExpression(node) {
        check(node.source, node.source);
      },
      CallExpression(node) {
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "require" &&
          node.arguments.length === 1 &&
          node.arguments[0]
        ) {
          check(node.arguments[0], node.arguments[0]);
        }
      },
      /**
       * `import("../x").Type` in a type position. typescript-eslint puts the
       * specifier in `argument` (a TSLiteralType); newer versions also expose
       * `source`.
       *
       * @param {Node & { argument?: unknown, source?: unknown }} node
       */
      TSImportType(node) {
        const candidate =
          node.source ??
          (typeof node.argument === "object" && node.argument !== null && "literal" in node.argument
            ? node.argument.literal
            : node.argument);

        check(node, candidate);
      },
    };
  },
};

export default rule;
