/** @import { Rule } from "eslint" */

/**
 * The JSX nodes this rule reads. ESTree's types do not include JSX.
 *
 * @typedef {object} JSXAttribute
 * @property {"JSXAttribute"} type
 * @property {[number, number]} range
 * @property {{ range: [number, number] }} name
 * @property {{ type: string, expression?: { type: string, value?: unknown } } | null} value
 */

/** @type {Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Require boolean JSX props set to `true` to use the shorthand form",
    },
    fixable: "code",
    schema: [],
    messages: {
      shorthand: "Write `{{name}}` instead of `{{name}}={true}`.",
    },
  },

  create(context) {
    const { sourceCode } = context;

    return {
      /** @param {unknown} node */
      JSXAttribute(node) {
        const attribute = /** @type {JSXAttribute} */ (node);
        const { value } = attribute;

        if (
          value?.type !== "JSXExpressionContainer" ||
          value.expression?.type !== "Literal" ||
          value.expression.value !== true
        ) {
          return;
        }

        const name = sourceCode.text.slice(...attribute.name.range);
        const estreeNode = /** @type {Rule.Node} */ (node);
        const hasComments = sourceCode.getCommentsInside(estreeNode).length > 0;

        context.report({
          node: estreeNode,
          messageId: "shorthand",
          data: { name },
          fix: hasComments ? null : (fixer) => fixer.replaceTextRange(attribute.range, name),
        });
      },
    };
  },
};

export default rule;
