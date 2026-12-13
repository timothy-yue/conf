// Type-checks, but breaks the module rules: a parent import, a barrel
// re-export and a default export.
import { describeTone } from "../valid/format";

export * from "@/valid/use-toggle";

export default function label(): string {
  return describeTone("neutral");
}
