/**
 * @import { Rule } from "eslint"
 * @import { FunctionDeclaration } from "estree"
 */

import { analyzeExports } from "../utils/components.js";

/** @type {Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Allow one exported component per file, and no other runtime exports beside it",
    },
    schema: [],
    messages: {
      extraComponent:
        "`{{name}}` is a second exported component; this file already exports `{{first}}`. Move it to its own file, or attach it to `{{first}}` with `Object.assign`.",
      nonComponentExport:
        "`{{name}}` is exported from a component file. Only the component (and types) may be exported; move `{{name}}` to its own module.",
    },
  },

  create(context) {
    return {
      Program(program) {
        const { componentExports, valueExports } = analyzeExports(program);
        const [first] = componentExports;

        if (!first) {
          return;
        }

        // Several exports of one declaration (`export function X` plus
        // `export default X`, or a compound root) are one component.
        /** @type {Set<FunctionDeclaration>} */
        const seenRoots = new Set();
        let isFirst = true;

        for (const entry of componentExports) {
          if (entry.root) {
            if (seenRoots.has(entry.root)) {
              continue;
            }

            seenRoots.add(entry.root);
          }

          if (isFirst) {
            isFirst = false;
            continue;
          }

          context.report({
            node: entry.node,
            messageId: "extraComponent",
            data: { name: entry.name, first: first.name },
          });
        }

        for (const entry of valueExports) {
          context.report({
            node: entry.node,
            messageId: "nonComponentExport",
            data: { name: entry.name },
          });
        }
      },
    };
  },
};

export default rule;
