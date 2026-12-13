/**
 * @import { Rule } from "eslint"
 * @import { FunctionDeclaration, Pattern } from "estree"
 */

import { analyzeExports, isComponentDeclaration } from "../utils/components.js";

/**
 * The TypeScript nodes this rule reads, which estree does not describe.
 *
 * @typedef {{ type: string, typeName?: { type: string, name?: string } }} TypeNode
 * @typedef {{ typeAnnotation?: { typeAnnotation: TypeNode } }} Annotated
 */

/**
 * The type annotation of a component's props parameter, looking through a
 * default value (`{ size }: Props = {}`).
 *
 * @param {Pattern} param
 * @returns {TypeNode | undefined}
 */
function propsAnnotation(param) {
  const target = param.type === "AssignmentPattern" ? param.left : param;

  return /** @type {Pattern & Annotated} */ (target).typeAnnotation?.typeAnnotation;
}

/** @type {Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Require a component's props to be typed by a named type: `Props` for the exported component, `<Name>Props` for any other",
    },
    schema: [],
    messages: {
      inlineType:
        "Declare the props of `{{component}}` as a named type, `interface {{expected}}`, instead of an inline object type.",
      wrongName: "The props of `{{component}}` must be typed as `{{expected}}`.",
    },
  },

  create(context) {
    /** @type {Set<FunctionDeclaration>} */
    let exported = new Set();

    return {
      Program(program) {
        exported = analyzeExports(program).exportedComponents;
      },

      FunctionDeclaration(node) {
        if (!isComponentDeclaration(node)) {
          return;
        }

        const [param] = node.params;
        const annotation = param ? propsAnnotation(param) : undefined;

        if (!annotation) {
          return;
        }

        const component = node.id.name;
        const expected = exported.has(node) ? "Props" : `${component}Props`;

        if (annotation.type === "TSTypeLiteral") {
          context.report({
            node: /** @type {Pattern} */ (param),
            messageId: "inlineType",
            data: { component, expected },
          });

          return;
        }

        const isExpected =
          annotation.type === "TSTypeReference" &&
          annotation.typeName?.type === "Identifier" &&
          annotation.typeName.name === expected;

        if (!isExpected) {
          context.report({
            node: /** @type {Pattern} */ (param),
            messageId: "wrongName",
            data: { component, expected },
          });
        }
      },
    };
  },
};

export default rule;
