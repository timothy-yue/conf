import { one } from "./cycle-a";

export function two(): number {
  return 2;
}

export function three(): number {
  return one() + 2;
}
