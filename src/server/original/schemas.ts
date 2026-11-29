import { z } from "zod";

export const sourceCreditSchema = z.object({
  code: z.string(),
  name: z.string(),
  kind: z.enum(["text", "lexicon", "morphology"]),
  license: z.string(),
  attribution: z.string(),
  url: z.string(),
  notes: z.string().nullable(),
});

export const wordSchema = z.object({
  verse: z.number().int().positive(),
  position: z.number().int().positive(),
  text: z.string(),
  translit: z.string().nullable(),
  gloss: z.string().nullable(),
  strongs: z.string().nullable(),
  lemma: z.string().nullable(),
  morph: z.string().nullable(),
});

export const originalChapterSchema = z.object({
  book: z.string(),
  bookName: z.string(),
  chapter: z.number().int().positive(),
  lang: z.enum(["grc", "hbo"]),
  dir: z.enum(["ltr", "rtl"]),
  source: sourceCreditSchema,
  credits: z.array(sourceCreditSchema),
  words: z.array(wordSchema),
  /** Grammar code (or part of one) to STEP's plain expansion. */
  morphology: z.record(z.string(), z.string()),
});
export type OriginalChapter = z.infer<typeof originalChapterSchema>;

export const lexiconEntrySchema = z.object({
  strongs: z.string(),
  lang: z.enum(["grc", "hbo"]),
  lemma: z.string(),
  translit: z.string().nullable(),
  morph: z.string().nullable(),
  gloss: z.string().nullable(),
  definition: z.string().nullable(),
  /** How many words in the original text carry this Strong's number. */
  occurrences: z.number().int(),
  source: sourceCreditSchema,
});
export type LexiconResponse = z.infer<typeof lexiconEntrySchema>;

export const occurrencesSchema = z.object({
  strongs: z.string(),
  total: z.number().int(),
  offset: z.number().int(),
  results: z.array(
    z.object({
      book: z.string(),
      bookName: z.string(),
      chapter: z.number().int(),
      verse: z.number().int(),
      word: z.string(),
      gloss: z.string().nullable(),
      /** English verse text (BSB or VBT), when published. */
      text: z.string().nullable(),
      path: z.string(),
    })
  ),
});
export type OccurrencesResponse = z.infer<typeof occurrencesSchema>;
