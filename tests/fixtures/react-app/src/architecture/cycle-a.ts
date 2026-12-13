// Imports cycle-b, which imports this file back.
import { three, two } from "./cycle-b";

export function one(): number {
  return two() - 1;
}

export function six(): number {
  return three() * 2;
}
