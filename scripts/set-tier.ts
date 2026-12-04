/**
 * Grants or removes Premium by hand (until payments exist).
 *
 *   npm run db:set-tier -- --email x@y.z --tier premium --until 2027-12-31 --source gift
 *
 * --tier free|premium (required) · --until YYYY-MM-DD (optional, valid through
 * that day, UTC) · --source launch|paid|gift (optional). Prints before/after.
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { parseSetTierArgs } from "@/features/access/admin";

async function main() {
  const parsed = parseSetTierArgs(process.argv.slice(2));
  if (!parsed.ok) {
    console.error(parsed.error);
    console.error(
      "Usage: npm run db:set-tier -- --email x@y.z --tier premium [--until 2027-12-31] [--source gift]"
    );
    process.exit(1);
  }
  const { email, tier, until, source } = parsed.value;
  const select = {
    email: true,
    tier: true,
    premiumUntil: true,
    premiumSource: true,
  } as const;
  const before = await prisma.user.findUnique({ where: { email }, select });
  if (!before) {
    console.error(`No member with email ${email}.`);
    process.exit(1);
  }
  const after = await prisma.user.update({
    where: { email },
    data: {
      tier: tier === "premium" ? "PREMIUM" : "FREE",
      premiumUntil: until,
      premiumSource: tier === "premium" ? source : null,
    },
    select,
  });
  console.log("before:", before);
  console.log("after: ", after);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : "Failed.");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
