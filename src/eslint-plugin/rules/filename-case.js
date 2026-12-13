/** @import { Rule } from "eslint" */

import path from "node:path";

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const CAMEL = /^[a-z][a-zA-Z0-9]*$/;

/**
 * Whether one dot-separated segment of a file name is acceptable.
 *
 * - `button`, `user-card`: kebab-case
 * - `_app`, `__root`, `+page`: a router prefix before a kebab-case name
 * - `$postId`, `$post-id`: a route parameter, camelCase allowed
 * - `[id]`, `[...slug]`, `[[...slug]]`, `(marketing)`: Next.js-style routes
 *
 * @param {string} segment
 */
function isValidSegment(segment) {
  if (KEBAB.test(segment)) {
    return true;
  }

  const prefixed = /^(?:__|_|\+)(.+)$/.exec(segment);

  if (prefixed?.[1] !== undefined) {
    return KEBAB.test(prefixed[1]);
  }

  const parameter = /^\$(.*)$/.exec(segment);

  if (parameter?.[1] !== undefined) {
    // A bare `$` is a splat route.
    return parameter[1] === "" || KEBAB.test(parameter[1]) || CAMEL.test(parameter[1]);
  }

  const dynamic = /^(?:\[\[\.\.\.(.+)\]\]|\[\.\.\.(.+)\]|\[(.+)\]|\((.+)\))$/.exec(segment);

  if (dynamic) {
    const inner = dynamic.slice(1).find((group) => group !== undefined) ?? "";

    return KEBAB.test(inner) || CAMEL.test(inner);
  }

  return false;
}

/**
 * Converts one segment to kebab-case, keeping a router prefix or bracket shape.
 *
 * @param {string} segment
 */
function toKebab(segment) {
  return segment
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replaceAll(/([A-Z]+)([A-Z][a-z])/g, "$1-$2")
    .replaceAll(/[\s_]+/g, "-")
    .replaceAll(/-{2,}/g, "-")
    .replaceAll(/^-|-$/g, "")
    .toLowerCase();
}

/**
 * @param {string} segment
 */
function suggestSegment(segment) {
  if (segment === "" || isValidSegment(segment)) {
    return segment;
  }

  const prefix = /^(?:__|_|\+|\$)/.exec(segment)?.[0] ?? "";

  return `${prefix}${toKebab(segment.slice(prefix.length))}`;
}

/**
 * Splits a file name on the dots that separate segments, leaving the dots of
 * `[...slug]` inside their brackets.
 *
 * @param {string} name
 */
function splitSegments(name) {
  /** @type {string[]} */
  const segments = [];
  let depth = 0;
  let current = "";

  for (const char of name) {
    if (char === "[" || char === "(") {
      depth += 1;
    } else if ((char === "]" || char === ")") && depth > 0) {
      depth -= 1;
    }

    if (char === "." && depth === 0) {
      segments.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  segments.push(current);

  return segments;
}

/** @type {Rule.RuleModule} */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Require kebab-case file names",
    },
    schema: [
      {
        type: "object",
        properties: {
          ignore: { type: "array", items: { type: "string" }, uniqueItems: true },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      notKebab: 'File name "{{name}}" is not kebab-case. Rename it to "{{suggestion}}".',
    },
  },

  create(context) {
    /** @type {{ ignore?: string[] }} */
    const options = context.options[0] ?? {};
    const ignore = (options.ignore ?? []).map((source) => new RegExp(source, "u"));

    return {
      Program(node) {
        const filename = context.physicalFilename;

        if (filename === "<input>" || filename === "<text>") {
          return;
        }

        const name = path.basename(filename);

        if (ignore.some((pattern) => pattern.test(name))) {
          return;
        }

        // A dotfile such as `.eslintrc.js` starts with an empty segment.
        const segments = splitSegments(name);
        const checked = segments[0] === "" ? segments.slice(1) : segments;

        if (checked.every(isValidSegment)) {
          return;
        }

        context.report({
          node,
          messageId: "notKebab",
          data: { name, suggestion: segments.map(suggestSegment).join(".") },
        });
      },
    };
  },
};

export default rule;
