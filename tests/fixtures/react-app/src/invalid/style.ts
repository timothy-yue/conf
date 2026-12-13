// Type-checks, but breaks the stylistic rules, one statement each.
import { type, Hash } from "./style-names";

interface Point {
  readonly x: number;
  readonly y: number;
}

export function style(point: Point, words: (string | number)[]): number {
  let total = point.x;
  total = total + point.y;
  let label = "";
  label = label || type;
  const y = point.y;
  const squared = Math.pow(y, 2);
  const pattern = new RegExp("^a+$");
  let a, b;
  a = b = squared;
  a += b;
  const origin = { x: 0, y: 0 } as Point;
  const lengths = words.map((word) => {
    return String(word).length;
  });
  if (!pattern.test(label)) {
    total += a + b;
  } else {
    total += origin.x + lengths.length + Hash.length;
  }
  return total;
}
