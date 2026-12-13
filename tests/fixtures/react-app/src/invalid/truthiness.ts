// Type-checks, but tests strings and numbers for truthiness and asserts a type.
export function describe(name: string, items: readonly string[], input: unknown): string {
  if (name) {
    return name;
  }

  if (items.length) {
    return items.join(", ");
  }

  const element = input as HTMLElement;

  return element.id;
}
