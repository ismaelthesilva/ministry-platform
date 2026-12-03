/**
 * Seeds the Bible in a Year plan: one English plan with 365 days.
 *
 *   npm run db:seed-plans
 *
 * Safe to re-run: it only touches the "bible-in-a-year" plan's own rows. It
 * never deletes users or their progress. (Revelation Bible Study is not in the
 * database: it is read from content/plans/revelation-bible-study.en.json.)
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import prisma from "@/lib/prisma";
import { parseReadings } from "@/features/plans/readings";

const SLUG = "bible-in-a-year";
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** "Jan-01,Genesis 1-3" → one reading per line, header skipped, BOM removed. */
export function readPlanCsv(file: string) {
  const lines = fs
    .readFileSync(file, "utf8")
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim());
  return lines.slice(1).map((line, i) => {
    const comma = line.indexOf(",");
    return {
      dayNumber: i + 1,
      date: line.slice(0, comma).trim(),
      bible: line.slice(comma + 1).trim(),
    };
  });
}

async function main() {
  const rows = readPlanCsv(path.resolve("scripts/en-bible.csv"));
  if (rows.length !== 365)
    throw new Error(`Expected 365 days, got ${rows.length}`);
  rows.forEach((r, i) => {
    if (!r.date.startsWith(MONTHS[new Date(2026, 0, i + 1).getMonth()])) {
      throw new Error(`Day ${r.dayNumber}: unexpected date "${r.date}"`);
    }
  });
  const unlinked = rows.flatMap((r) =>
    parseReadings(r.bible)
      .filter((p) => !p.ref)
      .map((p) => `day ${r.dayNumber}: ${p.label}`)
  );
  if (unlinked.length) {
    throw new Error(`Passages that do not parse:\n${unlinked.join("\n")}`);
  }

  const plan = await prisma.plan.upsert({
    where: { slug_language: { slug: SLUG, language: "en" } },
    update: {
      title: "Bible in a Year",
      description:
        "Read the whole Bible in 365 days. Revelation is read in the Veni Bible Translation; every other book in the Berean Standard Bible.",
    },
    create: {
      slug: SLUG,
      language: "en",
      title: "Bible in a Year",
      description:
        "Read the whole Bible in 365 days. Revelation is read in the Veni Bible Translation; every other book in the Berean Standard Bible.",
    },
  });
  await prisma.dailyReading.deleteMany({ where: { planId: plan.id } });
  await prisma.dailyReading.createMany({
    data: rows.map((r) => ({ planId: plan.id, ...r })),
  });
  console.log(`[seed-plans] ${SLUG}: ${rows.length} days`);
}

if (require.main === module) {
  main()
    .catch((err) => {
      console.error("[seed-plans] Failed:", err);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
