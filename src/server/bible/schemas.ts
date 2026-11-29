import { z } from "zod";

export const langSchema = z.enum(["pt", "en"]);

export const segmentSchema = z.object({
  verse: z.number().int().positive(),
  text: z.string(),
  startsVerse: z.boolean(),
});

export const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), text: z.string() }),
  z.object({ type: z.literal("paragraph"), segments: z.array(segmentSchema) }),
  z.object({ type: z.literal("poetry"), segments: z.array(segmentSchema) }),
]);

export const headingSchema = z.object({
  beforeVerse: z.number().int().positive(),
  text: z.string(),
});

export const verseSchema = z.object({
  verse: z.number().int().positive(),
  text: z.string(),
  note: z.string().optional(),
});

/** Shape of one chapter as the API returns it (and mobile will consume it). */
export const chapterResponseSchema = z.object({
  lang: langSchema,
  book: z.string(),
  bookName: z.string(),
  chapter: z.number().int().positive(),
  version: z.object({
    code: z.string(),
    name: z.string(),
    version: z.string(),
    license: z.string().nullable(),
    copyright: z.string().nullable(),
    sourceText: z.string().nullable(),
  }),
  headings: z.array(headingSchema),
  blocks: z.array(blockSchema),
  verses: z.array(verseSchema),
  prev: z.object({ book: z.string(), chapter: z.number() }).nullable(),
  next: z.object({ book: z.string(), chapter: z.number() }).nullable(),
});
export type ChapterResponse = z.infer<typeof chapterResponseSchema>;

export const booksResponseSchema = z.object({
  lang: langSchema,
  books: z.array(
    z.object({
      id: z.string(),
      slug: z.string(),
      name: z.string(),
      abbr: z.string(),
      testament: z.enum(["OT", "NT"]),
      chapters: z.array(z.number().int().positive()), // published chapter numbers
      totalChapters: z.number().int().positive(),
    })
  ),
});
export type BooksResponse = z.infer<typeof booksResponseSchema>;

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  book: z.string().optional(),
  notes: z.enum(["1", "0"]).optional(),
});

export const searchResponseSchema = z.object({
  lang: langSchema,
  query: z.string(),
  results: z.array(
    z.object({
      book: z.string(),
      bookName: z.string(),
      chapter: z.number(),
      verse: z.number(),
      text: z.string(),
      note: z.string().optional(),
      path: z.string(),
    })
  ),
});
export type SearchResponse = z.infer<typeof searchResponseSchema>;
