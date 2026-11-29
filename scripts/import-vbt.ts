/**
 * Import the local VBT JSON files into the database.
 *
 *   npm run db:import-vbt              # imports as DRAFT (hidden from readers)
 *   npm run db:import-vbt -- --publish # also publishes the chapters
 *
 * Idempotent. Requires the Veni migration to be applied first.
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import prisma from "@/lib/prisma";
import { transformVbtBook } from "@/server/bible/transform";
import { importBook } from "@/server/bible/import";
import type { Lang } from "@/features/bible";

const FILES: { lang: Lang; file: string }[] = [
  { lang: "pt", file: "src/content/vbt/revelation.json" },
  { lang: "en", file: "src/content/vbt/revelation.en.json" },
];

async function main() {
  const publish = process.argv.includes("--publish");
  for (const { lang, file } of FILES) {
    const raw = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
    const data = transformVbtBook(raw, lang);
    const res = await importBook(prisma, data, { publish });
    console.log(
      `[import-vbt] ${res.versionCode}: ${res.chapters} chapters, ${
        res.verses
      } verses (${publish ? "published" : "draft"})`
    );
  }
}

main()
  .catch((err) => {
    console.error("[import-vbt] Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
