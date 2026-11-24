/**
 * Import the Berean Standard Bible (public domain) for every book except
 * Revelation, which stays VBT-only.
 *
 *   npm run db:import-bsb                          # downloads bsb.txt, imports as DRAFT
 *   npm run db:import-bsb -- --publish             # also publishes
 *   npm run db:import-bsb -- --file ./bsb.txt      # use a local copy
 */
import "dotenv/config";
import fs from "fs";
import path from "path";
import prisma from "@/lib/prisma";
import { BSB_URL, parseBsb } from "@/server/bible/bsb";
import { importBook } from "@/server/bible/import";

async function main() {
  const publish = process.argv.includes("--publish");
  const fileArg = process.argv.indexOf("--file");
  const text =
    fileArg > -1
      ? fs.readFileSync(path.resolve(process.argv[fileArg + 1]), "utf8")
      : await fetch(BSB_URL).then((r) => {
          if (!r.ok) throw new Error(`Download failed: ${r.status}`);
          return r.text();
        });

  const data = parseBsb(text, { skip: ["REV"] });
  const res = await importBook(prisma, data, { publish });
  console.log(
    `[import-bsb] ${res.versionCode}: ${res.chapters} chapters, ${
      res.verses
    } verses (${publish ? "published" : "draft"})`
  );
}

main()
  .catch((err) => {
    console.error("[import-bsb] Failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
