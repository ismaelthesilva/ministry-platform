export type ConsentChange = {
  marketingConsent: boolean;
  marketingConsentAt?: Date;
  consentVersion?: string;
};

/**
 * What to store when the Communication checkbox is saved. Nothing changes
 * unless the answer changed: granting records when and under which privacy
 * text; withdrawing records the time of withdrawal.
 */
export function consentChange(
  current: boolean,
  next: boolean,
  now: Date,
  version: string
): ConsentChange {
  if (next === current) return { marketingConsent: current };
  return next
    ? {
        marketingConsent: true,
        marketingConsentAt: now,
        consentVersion: version,
      }
    : { marketingConsent: false, marketingConsentAt: now };
}
