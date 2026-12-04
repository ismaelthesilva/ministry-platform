import "server-only";
import prisma from "@/lib/prisma";
import { accessState, type AccessState } from "@/features/access";

/** Who is asking, resolved from the session's user id (never from the request). */
export async function commentaryAccess(
  userId: string | null,
  now: Date = new Date()
): Promise<AccessState> {
  if (!userId) return "locked";
  const row = await prisma.user.findUnique({
    where: { id: userId },
    select: { tier: true, premiumUntil: true },
  });
  if (!row) return "locked";
  return accessState(
    {
      tier: row.tier === "PREMIUM" ? "premium" : "free",
      premiumUntil: row.premiumUntil,
    },
    "commentary",
    now,
    process.env.PREMIUM_FREE_UNTIL
  );
}
