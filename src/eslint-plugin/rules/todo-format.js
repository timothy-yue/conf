/** @import { Rule } from "eslint" */

const VALID = /^(?:TODO|FIXME)\((?:#\d+|[A-Z][A-Z0-9]*-\d+|@?[A-Za-z0-9][\w.-]*)\): \S/;
const STARTS_WITH_TASK = /^(?:todo|fixme)\b/i;
const MENTIONS_TASK = /\b(?:TODO|FIXME)\b/;

/**
 * Whether a line of comment text is a task comment that this rule checks.
 *
 * @param {string} text
 */
function isTask(text) {
  return STARTS_WITH_TASK.test(text) || MENTIONS_TASK.test(text);
}

/**
 * Splits a comment into its lines, with block comment decoration (` * `)
 * stripped, and each line's offset from the start of the comment value.
 *
 * @param {string} value
 * @param {"Line" | "Block" | "Shebang"} type
 * @returns {{ text: string, line: number }[]}
 */
function commentLines(value, type) {
  if (type !== "Block") {
    return [{ text: value.trim(), line: 0 }];
  }

  return value.split(/\r?\n/).map((raw, line) => ({
    text: raw.replace(/^\s*\*?\s?/, "").trim(),
    line,
  }));
}

/** @type {Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Require TODO and FIXME comments to name an owner or issue",
    },
    schema: [],
    messages: {
      format:
        "Task comments must name an owner or issue: `TODO(#123): …`, `TODO(PROJ-42): …` or `FIXME(alice): …`.",
    },
  },

  create(context) {
    const { sourceCode } = context;

    return {
      Program() {
        for (const comment of sourceCode.getAllComments()) {
          const { loc } = comment;

          if (!loc) {
            continue;
          }

          for (const { text, line } of commentLines(comment.value, comment.type)) {
            // JSDoc `@todo` tags have their own convention.
            if (text.startsWith("@") || !isTask(text) || VALID.test(text)) {
              continue;
            }

            const lineNumber = loc.start.line + line;

            context.report({
              loc:
                line === 0
                  ? loc
                  : {
                      start: { line: lineNumber, column: 0 },
                      end: {
                        line: lineNumber,
                        column: sourceCode.lines[lineNumber - 1]?.length ?? 0,
                      },
                    },
              messageId: "format",
            });
          }
        }
      },
    };
  },
};

export default rule;
