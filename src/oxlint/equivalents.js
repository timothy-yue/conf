/**
 * ESLint rules from these configs that oxlint covers with a native rule of a
 * different name. The generator swaps them in (native rules are much faster
 * than JS plugins), and the hybrid ESLint layer uses the same table to switch
 * the ESLint rule off when oxlint runs its equivalent.
 *
 * Options carry over unchanged: each native rule accepts the same options as
 * the rule it replaces.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const NATIVE_EQUIVALENTS = {
  "@eslint-react/no-array-index-key": "react/no-array-index-key",
  "@stylistic/jsx-curly-brace-presence": "react/jsx-curly-brace-presence",
  "@stylistic/jsx-self-closing-comp": "react/self-closing-comp",
  "conf/jsx-boolean-shorthand": "react/jsx-boolean-value",
  "no-restricted-exports": "import/no-default-export",
};
