import "server-only";
import prisma from "@/lib/prisma";
import { consentChange } from "@/features/profile/consent";
import { CONSENT_VERSION, PROFILE_COLUMNS } from "@/features/profile/options";
import type { ProfileInput } from "@/features/profile/schema";

/**
 * Profile data is sensitive (faith background is GDPR Art. 9 data). Rules:
 * the user id always comes from the session, only the needed columns are
 * selected, and nothing here logs or throws a profile value.
 */

export async function getProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: PROFILE_COLUMNS,
  });
}

export async function saveProfile(
  userId: string,
  input: ProfileInput,
  now: Date = new Date()
): Promise<boolean> {
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { marketingConsent: true },
  });
  if (!current) return false;
  const { marketingConsent, ...fields } = input;
  await prisma.user.update({
    where: { id: userId },
    data: {
      ...fields,
      ...consentChange(
        current.marketingConsent,
        marketingConsent,
        now,
        CONSENT_VERSION
      ),
      profileUpdatedAt: now,
    },
    select: { id: true },
  });
  return true;
}
