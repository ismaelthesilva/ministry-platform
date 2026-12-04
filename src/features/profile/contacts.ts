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
