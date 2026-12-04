/**
 * The marketing contact list. Deliberately only four columns: faith
 * background and every other profile field must never be exported here.
 */
export const CONTACT_COLUMNS = [
  "email",
  "firstName",
  "country",
  "marketingConsentAt",
] as const;

export const ADULT_AGE = 18;
/** Newest birth year that is certainly 18 or older all year (birth month unknown). */
const latestAdultBirthYear = (now: Date) =>
  now.getUTCFullYear() - ADULT_AGE - 1;

/**
 * Members under 18 never get marketing, even with consent. Only the birth year
 * is stored, so someone who turns 18 this year counts as under 18 until next
 * year. A member with no birth year is not excluded (their age is unknown).
 */
export const isContactable = (birthYear: number | null, now: Date): boolean =>
  birthYear === null || birthYear <= latestAdultBirthYear(now);

/** Prisma filter for the export: consented, has an email, not under 18. */
export function contactsWhere(now: Date) {
  return {
    marketingConsent: true,
    email: { not: null },
    OR: [
      { birthYear: null },
      { birthYear: { lte: latestAdultBirthYear(now) } },
    ],
  };
}

export type ContactRow = {
  email: string | null;
  firstName: string | null;
  country: string | null;
  marketingConsentAt: Date | null;
};

/** Quotes a CSV cell and defuses spreadsheet formulas (=, +, -, @). */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function contactsCsv(rows: ContactRow[]): string {
  const lines = rows
    .filter((r) => r.email)
    .map((r) =>
      [
        r.email ?? "",
        r.firstName ?? "",
        r.country ?? "",
        r.marketingConsentAt?.toISOString() ?? "",
      ]
        .map(csvCell)
        .join(",")
    );
  return [CONTACT_COLUMNS.join(","), ...lines].join("\n") + "\n";
}
