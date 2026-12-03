/**
 * Checks the configured database is ready to serve Veni Bible Study.
 *
 *   npm run db:verify-veni
 *
 * Read-only. Exits 1 if any check fails. Needs DATABASE_URL in the environment.
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import prisma from "@/lib/prisma";
import { parseReadings } from "@/features/plans/readings";
import { studyPlanSchema } from "@/features/plans/study-plan";

interface Row {
  check: string;
  ok: boolean;
  detail: string;
}
const rows: Row[] = [];
const record = (check: string, ok: boolean, detail: string) =>
  rows.push({ check, ok, detail });

const PUBLISHED = { status: "PUBLISHED" as const };

async function main() {
  // 1. VBT-EN has the 22 chapters of Revelation, published.
  const vbt = await prisma.bibleVersion.findUnique({
    where: { code: "VBT-EN" },
    select: { status: true },
  });
  const revChapters = await prisma.chapter.findMany({
    where: {
      book: "REV",
      ...PUBLISHED,
      version: { code: "VBT-EN", ...PUBLISHED },
    },
    select: { chapter: true },
  });
  const revSet = new Set(revChapters.map((c) => c.chapter));
  record(
    "VBT-EN: Revelation chapters published",
    vbt?.status === "PUBLISHED" && revSet.size === 22,
    `${revSet.size}/22 (version ${vbt?.status ?? "missing"})`
  );

  // 2. BSB has 65 books and no Revelation.
  const bsbBooks = await prisma.chapter.groupBy({
    by: ["book"],
    where: { ...PUBLISHED, version: { code: "BSB", ...PUBLISHED } },
  });
  const bsbHasRev = bsbBooks.some((b) => b.book === "REV");
  record(
    "BSB: 65 books published, no Revelation",
    bsbBooks.length === 65 && !bsbHasRev,
    `${bsbBooks.length} books${bsbHasRev ? ", REV present" : ""}`
  );

  // 3. Revelation exists only in VBT.
  const revElsewhere = await prisma.chapter.count({
    where: {
      book: "REV",
      version: { language: "en", code: { not: "VBT-EN" } },
    },
  });
  record(
    "REV is in VBT only (English)",
    revElsewhere === 0,
    `${revElsewhere} chapters elsewhere`
  );

  // 4. Every one of the 365 days resolves to a published chapter.
  const plan = await prisma.plan.findFirst({
    where: { slug: "bible-in-a-year", language: "en" },
    include: { readings: { orderBy: { dayNumber: "asc" } } },
  });
  const published = await prisma.chapter.findMany({
    where: { ...PUBLISHED, version: { language: "en", ...PUBLISHED } },
    select: { book: true, chapter: true },
  });
  const have = new Set(published.map((c) => `${c.book}:${c.chapter}`));
  const days = plan?.readings ?? [];
  const bad = days.flatMap((d) => {
    const parts = parseReadings(d.bible ?? "");
    const missing = parts.filter(
      (p) => !p.ref || !have.has(`${p.ref.book}:${p.ref.chapter}`)
    );
    return parts.length === 0 || missing.length
      ? [`day ${d.dayNumber} (${d.bible ?? "empty"})`]
      : [];
  });
  record(
    "Bible in a Year: 365 days, each opens a published chapter",
    days.length === 365 && bad.length === 0,
    `${days.length} days; ${bad.length} unresolved${
      bad.length
        ? `: ${bad.slice(0, 5).join(", ")}${bad.length > 5 ? "…" : ""}`
        : ""
    }`
  );

  // 5. All 42 study sessions point at published VBT verses.
  const study = studyPlanSchema.parse(
    JSON.parse(
      fs.readFileSync(
        path.resolve("content/plans/revelation-bible-study.en.json"),
        "utf8"
      )
    )
  );
  const verses = await prisma.verse.findMany({
    where: {
      chapter: {
        book: "REV",
        ...PUBLISHED,
        version: { code: "VBT-EN", ...PUBLISHED },
      },
    },
    select: { verse: true, chapter: { select: { chapter: true } } },
  });
  const verseSet = new Set(
    verses.map((v) => `${v.chapter.chapter}:${v.verse}`)
  );
  const broken: string[] = [];
  for (const s of study.sessions) {
    for (const r of s.passage.ranges) {
      for (let v = r.from; v <= r.to; v++) {
        if (!verseSet.has(`${r.chapter}:${v}`)) {
          broken.push(`session ${s.number} (${r.chapter}:${v})`);
          break;
        }
      }
    }
  }
  record(
    "Revelation Bible Study: 42 sessions resolve to published VBT verses",
    study.sessions.length === 42 && broken.length === 0,
    `${study.sessions.length} sessions; ${broken.length} with missing verses${
      broken.length ? `: ${broken.slice(0, 5).join(", ")}` : ""
    }`
  );

  const w = Math.max(...rows.map((r) => r.check.length));
  for (const r of rows) {
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.check.padEnd(w)}  ${r.detail}`);
  }
  if (rows.some((r) => !r.ok)) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error("[verify-veni] Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
