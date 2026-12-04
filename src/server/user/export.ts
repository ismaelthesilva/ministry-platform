import "server-only";
import prisma from "@/lib/prisma";
import { PROFILE_COLUMNS } from "@/features/profile/options";
import { getLibrary } from "./service";

/**
 * Everything held about one member, for their own download. Every query is
 * filtered by the session's user id. Password hash and reset tokens are never
 * selected.
 */
export async function buildExport(userId: string, now: Date = new Date()) {
  const [profile, library] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...PROFILE_COLUMNS,
        selectedPlan: true,
        preferredLanguage: true,
        tier: true,
        premiumUntil: true,
        termsAcceptedAt: true,
        ageConfirmedAt: true,
        createdAt: true,
      },
    }),
    getLibrary(userId),
  ]);
  if (!profile) return null;
  return {
    app: "Veni Bible Study",
    exportedAt: now.toISOString(),
    profile,
    library, // bookmarks, highlights, notes, history, progress
  };
}
