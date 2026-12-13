/** @import { Rule } from "eslint" */

import { isComponentDeclaration } from "../utils/components.js";

/** @type {Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Require components to destructure their props in the signature",
    },
    schema: [],
    messages: {
      destructure:
        "Destructure the props of `{{component}}` in its signature: `function {{component}}({ … }: Props)`.",
    },
  },

  create(context) {
    return {
      FunctionDeclaration(node) {
        if (!isComponentDeclaration(node)) {
          return;
        }

        const [param] = node.params;

        if (!param) {
          return;
        }

        const target = param.type === "AssignmentPattern" ? param.left : param;

        if (target.type === "ObjectPattern") {
          return;
        }

        context.report({
          node: param,
          messageId: "destructure",
          data: { component: node.id.name },
        });
      },
    };
  },
};

export default rule;
