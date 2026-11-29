/**
 * Import Greek NT, Hebrew OT, lexicons and grammar tables from STEP Bible data
 * (https://github.com/STEPBible/STEPBible-Data, CC BY 4.0).
 *
 *   npm run db:import-original -- --dir <folder>
 *
 * Expected files in <folder> (download from the repo, keep the CC BY ones only):
 *   tagnt1.txt  TAGNT Mat-Jhn        tagnt2.txt  TAGNT Act-Rev
 *   tahot1.txt  TAHOT Gen-Deu        tahot2.txt  TAHOT Jos-Est
 *   tahot3.txt  TAHOT Job-Sng        tahot4.txt  TAHOT Isa-Mal
 *   tbesg.txt   TBESG lexicon        tbesh.txt   TBESH lexicon
 *   tegmc.txt   TEGMC Greek morph    tehmc.txt   TEHMC Hebrew morph
 *
 * Idempotent: each source is replaced as a whole. Requires the
 * 20261124000000_veni_original_language migration.
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import prisma from "@/lib/prisma";
import {
  parseLexicon,
  parseMorphCodes,
  parseTagnt,
  parseTahot,
  type ParsedWord,
} from "@/server/original/step";

const STEP =
  "STEP Bible (www.STEPBible.org), based on work at Tyndale House Cambridge";
const STEP_URL = "https://github.com/STEPBible/STEPBible-Data";
const CC = "CC BY 4.0";

const SOURCES = {
  SBLGNT: {
    name: "SBL Greek New Testament, as tagged in STEP TAGNT",
    language: "grc",
    kind: "text",
    version: "TAGNT",
    notes:
      "Only words marked as present in the SBLGNT (Holmes 2010) are kept. Spelling and punctuation are STEP's (NA28/THGNT based), not the SBLGNT's own. Word order follows STEP.",
  },
  WLC: {
    name: "Westminster Leningrad Codex, as tagged in STEP TAHOT",
    language: "hbo",
    kind: "text",
    version: "TAHOT",
    notes:
      "Leningrad Codex text via OpenScriptures, corrected from colour scans by STEP. Only Leningrad words are kept; ketiv/qere alternatives and apparatus additions are left out.",
  },
  TBESG: {
    name: "Translators Brief lexicon of Extended Strongs for Greek",
    language: "grc",
    kind: "lexicon",
    version: "TBESG",
    notes:
      "Abbott-Smith based brief definitions. Definitions converted from HTML to plain text.",
  },
  TBESH: {
    name: "Translators Brief lexicon of Extended Strongs for Hebrew",
    language: "hbo",
    kind: "lexicon",
    version: "TBESH",
    notes: "Abridged BDB. Definitions converted from HTML to plain text.",
  },
  TEGMC: {
    name: "Translators Expansion of Greek Morphology Codes",
    language: "grc",
    kind: "morphology",
    version: "TEGMC",
    notes: null,
  },
  TEHMC: {
    name: "Translators Expansion of Hebrew Morphology Codes",
    language: "hbo",
    kind: "morphology",
    version: "TEHMC",
    notes: null,
  },
} as const;

type Code = keyof typeof SOURCES;

const dirArg = process.argv.indexOf("--dir");
if (dirArg < 0 || !process.argv[dirArg + 1]) {
  console.error("Usage: npm run db:import-original -- --dir <folder>");
  process.exit(1);
}
const DIR = path.resolve(process.argv[dirArg + 1]);
const read = (f: string) => fs.readFileSync(path.join(DIR, f), "utf8");

async function chunked<T>(
  rows: T[],
  size: number,
  fn: (c: T[]) => Promise<unknown>
) {
  for (let i = 0; i < rows.length; i += size) await fn(rows.slice(i, i + size));
}

async function source(code: Code) {
  const s = SOURCES[code];
  const data = {
    name: s.name,
    language: s.language,
    kind: s.kind,
    version: s.version,
    license: CC,
    attribution: STEP,
    url: STEP_URL,
    notes: s.notes,
  };
  return prisma.originalSource.upsert({
    where: { code },
    create: { code, ...data },
    update: data,
  });
}

async function importWords(code: "SBLGNT" | "WLC", words: ParsedWord[]) {
  const src = await source(code);
  await prisma.originalWord.deleteMany({ where: { sourceId: src.id } });
  await chunked(words, 3000, (c) =>
    prisma.originalWord.createMany({
      data: c.map((w) => ({ ...w, sourceId: src.id })),
    })
  );
  console.log(`[import-original] ${code}: ${words.length} words`);
}

async function importLexicon(code: "TBESG" | "TBESH", file: string) {
  const src = await source(code);
  const rows = parseLexicon(read(file));
  await prisma.lexiconEntry.deleteMany({ where: { sourceId: src.id } });
  await chunked(rows, 2000, (c) =>
    prisma.lexiconEntry.createMany({
      data: c.map((r) => ({ ...r, sourceId: src.id })),
    })
  );
  console.log(`[import-original] ${code}: ${rows.length} entries`);
}

async function importMorph(code: "TEGMC" | "TEHMC", file: string) {
  const src = await source(code);
  const rows = parseMorphCodes(read(file));
  await prisma.morphCode.deleteMany({ where: { sourceId: src.id } });
  await chunked(rows, 2000, (c) =>
    prisma.morphCode.createMany({
      data: c.map((r) => ({ ...r, sourceId: src.id })),
    })
  );
  console.log(`[import-original] ${code}: ${rows.length} codes`);
}

async function main() {
  await importMorph("TEGMC", "tegmc.txt");
  await importMorph("TEHMC", "tehmc.txt");
  await importLexicon("TBESG", "tbesg.txt");
  await importLexicon("TBESH", "tbesh.txt");
  await importWords("SBLGNT", [
    ...parseTagnt(read("tagnt1.txt")),
    ...parseTagnt(read("tagnt2.txt")),
  ]);
  await importWords(
    "WLC",
    ["tahot1.txt", "tahot2.txt", "tahot3.txt", "tahot4.txt"].flatMap((f) =>
      parseTahot(read(f))
    )
  );
}

main()
  .catch((err) => {
    console.error("[import-original] Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
