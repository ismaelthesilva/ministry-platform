/**
 * Who may use which Veni feature. Pure TypeScript (no React, no Prisma) so the
 * server, the tests and a future mobile app share one definition.
 *
 * Premium is "free for now": while launch access is active everyone gets the
 * Premium features. Flip `PREMIUM_FREE_UNTIL` and free members lose them, with
 * no code change. Payments are not part of this module.
 */

export type Tier = "free" | "premium";
export type Feature = "commentary"; // add more later

export const FEATURE_TIER: Record<Feature, Tier> = { commentary: "premium" };

export type AccessUser = { tier: Tier; premiumUntil: Date | null };
export type AccessState = "unlocked-launch" | "unlocked-premium" | "locked";

let warned = false;
const warnOnce = (value: string) => {
  if (warned) return;
  warned = true;
  console.warn(
    `PREMIUM_FREE_UNTIL is not "forever" or an ISO date (got ${JSON.stringify(
      value
    )}); launch access is off.`
  );
};
/** Test helper: lets the warning fire again. */
export const resetLaunchWarning = () => {
  warned = false;
};

const ISO =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

/**
 * unset → off · "forever" → always on · ISO date → on until that instant
 * (a date without a time ends at 00:00 UTC of that day) · anything else → off.
 */
export function launchAccessActive(
  now: Date,
  freeUntil: string | undefined
): boolean {
  const value = freeUntil?.trim();
  if (!value) return false;
  if (value.toLowerCase() === "forever") return true;
  const until = ISO.test(value) ? Date.parse(value) : NaN;
  if (Number.isNaN(until)) {
    warnOnce(value);
    return false;
  }
  return now.getTime() < until;
}

const hasPremium = (user: AccessUser, now: Date) =>
  user.tier === "premium" ||
  (user.premiumUntil !== null && user.premiumUntil.getTime() > now.getTime());

export function accessState(
  user: AccessUser | null,
  feature: Feature,
  now: Date,
  freeUntil?: string
): AccessState {
  if (!user) return "locked";
  if (FEATURE_TIER[feature] === "free") return "unlocked-premium";
  // A real Premium member is never shown the "free during launch" badge.
  if (hasPremium(user, now)) return "unlocked-premium";
  if (launchAccessActive(now, freeUntil)) return "unlocked-launch";
  return "locked";
}

export function canAccess(
  user: AccessUser | null,
  feature: Feature,
  now: Date,
  freeUntil?: string
): boolean {
  return accessState(user, feature, now, freeUntil) !== "locked";
}

/** What the plan card should say about the study notes. */
export type NotesLine = "launch" | "premium" | "none";
export function notesLine(
  user: AccessUser | null,
  now: Date,
  freeUntil?: string
): NotesLine {
  if (launchAccessActive(now, freeUntil))
    return user && hasPremium(user, now) ? "none" : "launch";
  return user && hasPremium(user, now) ? "none" : "premium";
}
