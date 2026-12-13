// Breaks the feature boundary: cart reaches into auth.
import { currentUserId } from "@/architecture/features/auth/session";

export function cartOwner(): string {
  return currentUserId();
}
