import type { PrismaClient } from "@prisma/client";
import type { ImportData } from "./transform";

export interface ImportOptions {
  /** Mark chapters PUBLISHED. Default: leave new chapters as DRAFT. */
  publish?: boolean;
}

/**
 * Idempotent: re-running replaces the verses of each chapter and keeps ids stable.
 * A chapter's existing status is kept unless `publish` is set.
 */
export async function importBook(
  prisma: PrismaClient,
  data: ImportData,
  { publish = false }: ImportOptions = {}
) {
  const v = data.version;
  const version = await prisma.bibleVersion.upsert({
    where: { code: v.code },
    create: {
      ...v,
      status: publish ? "PUBLISHED" : "DRAFT",
      publishedAt: publish ? new Date() : null,
    },
    update: {
      name: v.name,
      version: v.version,
      sourceText: v.sourceText,
      license: v.license,
      copyright: v.copyright,
      ...(publish ? { status: "PUBLISHED", publishedAt: new Date() } : {}),
    },
  });

  let verses = 0;
  for (const c of data.chapters) {
    const status = publish ? ("PUBLISHED" as const) : undefined;
    await prisma.$transaction(async (tx) => {
      const chapter = await tx.chapter.upsert({
        where: {
          versionId_book_chapter: {
            versionId: version.id,
            book: c.book,
            chapter: c.chapter,
          },
        },
        create: {
          versionId: version.id,
          book: c.book,
          chapter: c.chapter,
          headings: c.headings,
          blocks: c.blocks,
          status: status ?? "DRAFT",
        },
        update: {
          headings: c.headings,
          blocks: c.blocks,
          ...(status ? { status } : {}),
        },
      });
      await tx.verse.deleteMany({ where: { chapterId: chapter.id } });
      await tx.verse.createMany({
        data: c.verses.map((x) => ({
          chapterId: chapter.id,
          verse: x.verse,
          text: x.text,
          note: x.note ?? null,
        })),
      });
    });
    verses += c.verses.length;
  }
  return { versionCode: version.code, chapters: data.chapters.length, verses };
}
