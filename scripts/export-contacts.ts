/**
 * Exports the contacts who agreed to hear from you, as CSV on stdout.
 *
 *   npm run db:export-contacts -- --confirm > contacts.csv
 *
 * Only members with marketingConsent = true. Only four columns: email,
 * firstName, country, marketingConsentAt. Faith background and every other
 * profile field are never exported here. Refuses to run without --confirm.
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { contactsCsv } from "@/features/profile/contacts";

async function main() {
  if (!process.argv.includes("--confirm")) {
    console.error(
      "Refusing to run without --confirm. This exports personal data (email, first name, country) of members who consented to marketing."
    );
    process.exit(1);
  }
  const rows = await prisma.user.findMany({
    where: { marketingConsent: true, email: { not: null } },
    select: {
      email: true,
      firstName: true,
      country: true,
      marketingConsentAt: true,
    },
    orderBy: { marketingConsentAt: "asc" },
  });
  process.stdout.write(contactsCsv(rows));
  console.error(`Exported ${rows.length} contact(s).`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : "Export failed.");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
