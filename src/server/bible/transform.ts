import { z } from "zod";
import { getBook } from "@/features/bible";
import type { Lang } from "@/features/bible";
import { blockSchema, headingSchema, verseSchema } from "./schemas";

/** Source file format published in the veni-bible repository. */
const sourceBookSchema = z.object({
  translation: z.string(),
  abbreviation: z.string(),
  language: z.string(),
  book: z.string(),
  bookName: z.string(),
  version: z.string(),
  license: z.string().optional(),
  copyright: z.string().optional(),
  sourceText: z.string().optional(),
  chapters: z.array(
    z.object({
      chapter: z.number().int().positive(),
      headings: z.array(headingSchema),
      verses: z.array(verseSchema),
      blocks: z.array(blockSchema),
    })
  ),
});

export interface ImportChapter {
  book: string;
  chapter: number;
  headings: z.infer<typeof headingSchema>[];
  blocks: z.infer<typeof blockSchema>[];
  verses: z.infer<typeof verseSchema>[];
}

export interface ImportData {
  version: {
    code: string;
    name: string;
    language: Lang;
    version: string;
    sourceText: string | null;
    license: string | null;
    copyright: string | null;
  };
  chapters: ImportChapter[];
}

/**
 * Validate a VBT source file and convert it into rows ready to store.
 * Throws with a clear message if the content is not what the engine expects.
 */
export function transformVbtBook(raw: unknown, lang: Lang): ImportData {
  const src = sourceBookSchema.parse(raw);

  const info = getBook(src.book);
  if (!info) throw new Error(`Unknown book id "${src.book}"`);
  if (src.chapters.length !== info.chapters) {
    throw new Error(
      `${src.book}: expected ${info.chapters} chapters, found ${src.chapters.length}`
    );
  }

  const numbers = src.chapters.map((c) => c.chapter);
  const expected = Array.from({ length: info.chapters }, (_, i) => i + 1);
  if (JSON.stringify(numbers) !== JSON.stringify(expected)) {
    throw new Error(
      `${src.book}: chapters must be numbered 1..${info.chapters} in order`
    );
  }

  for (const c of src.chapters) {
    const seen = new Set<number>();
    for (const v of c.verses) {
      if (seen.has(v.verse))
        throw new Error(`${src.book} ${c.chapter}: duplicate verse ${v.verse}`);
      seen.add(v.verse);
    }
    if (c.verses.length === 0)
      throw new Error(`${src.book} ${c.chapter}: no verses`);
  }

  return {
    version: {
      code: `VBT-${lang.toUpperCase()}`,
      name: src.translation,
      language: lang,
      version: src.version,
      sourceText: src.sourceText ?? null,
      license: src.license ?? null,
      copyright: src.copyright ?? null,
    },
    chapters: src.chapters.map((c) => ({
      book: src.book,
      chapter: c.chapter,
      headings: c.headings,
      blocks: c.blocks,
      verses: c.verses,
    })),
  };
}
