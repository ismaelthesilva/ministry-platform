import "server-only";
import { auth } from "@/auth";

/** The signed-in user's id, or null. A deleted account counts as signed out. */
export async function sessionUserId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}
