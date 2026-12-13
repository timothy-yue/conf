/**
 * @import {
 *   CallExpression,
 *   Expression,
 *   FunctionDeclaration,
 *   MaybeNamedClassDeclaration,
 *   MaybeNamedFunctionDeclaration,
 *   Node,
 *   Pattern,
 *   Program,
 *   SpreadElement,
 * } from "estree"
 */

/**
 * Component detection shared by the component rules.
 *
 * - A component is a function declaration whose name starts with an uppercase
 *   letter. Arrow and function expressions are not components here:
 *   `func-style` already turns every named function into a declaration.
 * - An exported component is one exported directly (`export function X`,
 *   `export default function X`, `export { X }`, `export default X`), or the
 *   root of a wrapper call in an exported variable's initializer:
 *   `Object.assign(Root, { ...parts })`, `memo(X)`, `forwardRef(X)`, `lazy(X)`,
 *   bare or as a `React.` member, nested in any combination.
 *
 * Only syntax is used, no type information, so this runs unchanged in ESLint
 * and in oxlint's JS plugin runtime.
 */

/**
 * Any node that can appear as a top-level statement or export declaration,
 * including the possibly anonymous declarations of `export default`.
 *
 * @typedef {Node | MaybeNamedClassDeclaration | MaybeNamedFunctionDeclaration} AnyNode
 */

/**
 * The result of resolving an exported expression.
 *
 * @typedef {object} Resolved
 * @property {boolean} isComponent Whether the expression is a component.
 * @property {FunctionDeclaration | undefined} root The component declaration it
 *   resolves to, when there is one in this file.
 */

/**
 * @typedef {object} ExportEntry
 * @property {string} name The exported name (`default` for a default export).
 * @property {Node} node The node to report on.
 * @property {FunctionDeclaration | undefined} root The component declaration
 *   behind the export, when it is a component defined in this file.
 */

/**
 * @typedef {object} ModuleExports
 * @property {ExportEntry[]} componentExports Exports that are components.
 * @property {ExportEntry[]} valueExports Runtime exports that are not
 *   components. Type-only exports are left out.
 * @property {Set<FunctionDeclaration>} exportedComponents Component
 *   declarations that are exported, directly or as a wrapper's root.
 */

/** Declarations that only exist at the type level. */
const TYPE_DECLARATIONS = new Set([
  "TSInterfaceDeclaration",
  "TSTypeAliasDeclaration",
  "TSDeclareFunction",
]);

/** Expression wrappers that TypeScript erases. */
const TYPE_WRAPPERS = new Set([
  "TSAsExpression",
  "TSSatisfiesExpression",
  "TSNonNullExpression",
  "TSTypeAssertion",
  "TSInstantiationExpression",
]);

/** Calls whose result is always a component. */
const COMPONENT_FACTORIES = new Set(["memo", "forwardRef", "lazy"]);

/** @type {Resolved} */
const NOT_A_COMPONENT = { isComponent: false, root: undefined };

/** @param {string} name */
function isComponentName(name) {
  return /^[A-Z]/u.test(name);
}

/**
 * @param {AnyNode} node
 * @returns {node is FunctionDeclaration}
 */
export function isComponentDeclaration(node) {
  return node.type === "FunctionDeclaration" && node.id !== null && isComponentName(node.id.name);
}

/**
 * Whether a node is marked type-only (`export type { X }`, `type X`
 * specifiers), a TypeScript extension estree does not describe.
 *
 * @param {AnyNode} node
 */
function isTypeOnly(node) {
  return "exportKind" in node && node.exportKind === "type";
}

/**
 * Whether a declaration emits nothing at runtime: interfaces, type aliases,
 * overload signatures and `declare` statements.
 *
 * @param {AnyNode} node
 */
function isTypeDeclaration(node) {
  return TYPE_DECLARATIONS.has(node.type) || ("declare" in node && node.declare === true);
}

/**
 * @param {Node} node An `Identifier` or string `Literal` in an export specifier.
 */
function nameOf(node) {
  if (node.type === "Identifier") {
    return node.name;
  }

  return node.type === "Literal" ? String(node.value) : "";
}

/**
 * Names bound by a destructuring pattern, for `export const { a, b } = …`.
 *
 * @param {Pattern} pattern
 * @returns {string[]}
 */
function patternNames(pattern) {
  switch (pattern.type) {
    case "Identifier":
      return [pattern.name];
    case "ObjectPattern":
      return pattern.properties.flatMap((property) =>
        patternNames(property.type === "RestElement" ? property.argument : property.value),
      );
    case "ArrayPattern":
      return pattern.elements.flatMap((element) => (element ? patternNames(element) : []));
    case "RestElement":
      return patternNames(pattern.argument);
    case "AssignmentPattern":
      return patternNames(pattern.left);
    case "MemberExpression":
      return [];
  }
}

/**
 * The name of a component wrapper call (`Object.assign`, `memo`, `forwardRef`
 * or `lazy`, bare or as a member such as `React.memo`), or undefined.
 *
 * @param {CallExpression} call
 * @returns {"assign" | "factory" | undefined}
 */
function wrapperKind({ callee }) {
  if (callee.type === "Identifier") {
    return COMPONENT_FACTORIES.has(callee.name) ? "factory" : undefined;
  }

  if (callee.type !== "MemberExpression" || callee.computed) {
    return undefined;
  }

  if (callee.property.type !== "Identifier") {
    return undefined;
  }

  if (
    callee.property.name === "assign" &&
    callee.object.type === "Identifier" &&
    callee.object.name === "Object"
  ) {
    return "assign";
  }

  return COMPONENT_FACTORIES.has(callee.property.name) ? "factory" : undefined;
}

/**
 * Analyses a module's top-level exports.
 *
 * @param {Program} program
 * @returns {ModuleExports}
 */
export function analyzeExports(program) {
  /** @type {Map<string, FunctionDeclaration>} */
  const functions = new Map();
  /** @type {Map<string, Expression | null | undefined>} */
  const variables = new Map();
  /** @type {Set<string>} */
  const typeNames = new Set();

  /** @param {AnyNode} declaration */
  function declare(declaration) {
    if (declaration.type === "FunctionDeclaration" && declaration.id) {
      functions.set(declaration.id.name, /** @type {FunctionDeclaration} */ (declaration));
    } else if (declaration.type === "VariableDeclaration") {
      for (const declarator of declaration.declarations) {
        if (declarator.id.type === "Identifier") {
          variables.set(declarator.id.name, declarator.init);
        }
      }
    } else if (isTypeDeclaration(declaration) && "id" in declaration) {
      const { id } = declaration;

      if (id && typeof id === "object" && "name" in id && typeof id.name === "string") {
        typeNames.add(id.name);
      }
    }
  }

  for (const statement of program.body) {
    if (
      (statement.type === "ExportNamedDeclaration" ||
        statement.type === "ExportDefaultDeclaration") &&
      statement.declaration
    ) {
      declare(statement.declaration);
    } else {
      declare(statement);
    }
  }

  /**
   * @param {Expression | SpreadElement | null | undefined} expression
   * @param {Set<string>} seen Identifiers already followed, against cycles.
   * @returns {Resolved}
   */
  function resolve(expression, seen) {
    if (!expression) {
      return NOT_A_COMPONENT;
    }

    if (TYPE_WRAPPERS.has(expression.type) && "expression" in expression) {
      return resolve(/** @type {Expression} */ (expression.expression), seen);
    }

    if (expression.type === "Identifier") {
      if (seen.has(expression.name)) {
        return NOT_A_COMPONENT;
      }

      seen.add(expression.name);

      const declaration = functions.get(expression.name);

      if (declaration) {
        return isComponentDeclaration(declaration)
          ? { isComponent: true, root: declaration }
          : NOT_A_COMPONENT;
      }

      return variables.has(expression.name)
        ? resolve(variables.get(expression.name), seen)
        : NOT_A_COMPONENT;
    }

    if (expression.type === "CallExpression") {
      const kind = wrapperKind(expression);

      if (kind === "assign") {
        return resolve(expression.arguments[0], seen);
      }

      if (kind === "factory") {
        return { isComponent: true, root: resolve(expression.arguments[0], seen).root };
      }
    }

    return NOT_A_COMPONENT;
  }

  /** @type {ExportEntry[]} */
  const componentExports = [];
  /** @type {ExportEntry[]} */
  const valueExports = [];

  /**
   * @param {string} name
   * @param {Node} node
   * @param {Resolved} resolved
   */
  function record(name, node, resolved) {
    if (resolved.isComponent) {
      componentExports.push({ name, node, root: resolved.root });
    } else if (!valueExports.some((entry) => entry.name === name)) {
      // Overload signatures repeat a name; report it once.
      valueExports.push({ name, node, root: undefined });
    }
  }

  /**
   * @param {string} name
   * @param {Node} node
   */
  function recordValue(name, node) {
    record(name, node, NOT_A_COMPONENT);
  }

  for (const statement of program.body) {
    if (statement.type === "ExportNamedDeclaration") {
      if (isTypeOnly(statement)) {
        continue;
      }

      const { declaration } = statement;

      if (declaration) {
        if (isTypeDeclaration(declaration)) {
          continue;
        }

        if (declaration.type === "FunctionDeclaration") {
          record(declaration.id.name, declaration, resolve(declaration.id, new Set()));
        } else if (declaration.type === "VariableDeclaration") {
          for (const declarator of declaration.declarations) {
            if (declarator.id.type === "Identifier") {
              record(declarator.id.name, declarator, resolve(declarator.init, new Set()));
            } else {
              for (const name of patternNames(declarator.id)) {
                recordValue(name, declarator);
              }
            }
          }
        } else if ("id" in declaration && declaration.id) {
          // Classes, and TypeScript enums and namespaces.
          recordValue(nameOf(declaration.id), declaration);
        }

        continue;
      }

      for (const specifier of statement.specifiers) {
        if (isTypeOnly(specifier)) {
          continue;
        }

        const name = nameOf(specifier.exported);
        const local = nameOf(specifier.local);

        if (statement.source) {
          // A re-export: nothing to resolve in this file.
          recordValue(name, specifier);
        } else if (typeNames.has(local) && !functions.has(local) && !variables.has(local)) {
          continue;
        } else {
          record(name, specifier, resolve({ type: "Identifier", name: local }, new Set()));
        }
      }
    } else if (statement.type === "ExportDefaultDeclaration") {
      const { declaration } = statement;

      if (isTypeDeclaration(declaration)) {
        continue;
      }

      if (declaration.type === "FunctionDeclaration") {
        record(
          "default",
          statement,
          isComponentDeclaration(declaration)
            ? { isComponent: true, root: declaration }
            : NOT_A_COMPONENT,
        );
      } else if (declaration.type === "ClassDeclaration") {
        recordValue("default", statement);
      } else if (
        declaration.type === "Identifier" &&
        typeNames.has(declaration.name) &&
        !functions.has(declaration.name) &&
        !variables.has(declaration.name)
      ) {
        continue;
      } else {
        record("default", statement, resolve(declaration, new Set()));
      }
    } else if (statement.type === "ExportAllDeclaration" && !isTypeOnly(statement)) {
      recordValue(statement.exported ? nameOf(statement.exported) : "*", statement);
    }
  }

  return {
    componentExports,
    valueExports,
    exportedComponents: new Set(
      componentExports.flatMap((entry) => (entry.root ? [entry.root] : [])),
    ),
  };
}
