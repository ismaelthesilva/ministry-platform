import "server-only";
import prisma from "@/lib/prisma";
import {
  BOOKS,
  baseStrongs,
  bookName,
  getBook,
  morphCandidates,
  morphParts,
  normalizeStrongs,
  originalLangOf,
  passagePath,
  type OriginalLang,
} from "@/features/bible";
import type {
  LexiconResponse,
  OccurrencesResponse,
  OriginalChapter,
} from "./schemas";

const TEXT: Record<OriginalLang, string> = { grc: "SBLGNT", hbo: "WLC" };
const LEXICON: Record<OriginalLang, string> = { grc: "TBESG", hbo: "TBESH" };
const MORPH: Record<OriginalLang, string> = { grc: "TEGMC", hbo: "TEHMC" };

type SourceRow = {
  code: string;
  name: string;
  kind: string;
  license: string;
  attribution: string;
  url: string;
  notes: string | null;
};

const credit = (s: SourceRow) => ({
  code: s.code,
  name: s.name,
  kind: s.kind as "text" | "lexicon" | "morphology",
  license: s.license,
  attribution: s.attribution,
  url: s.url,
  notes: s.notes,
});

const langOfStrongs = (s: string): OriginalLang =>
  s.startsWith("G") ? "grc" : "hbo";

/** The Greek (NT) or Hebrew (OT) text of a chapter, with credits and grammar. */
export async function getOriginalChapter(
  book: string,
  chapter: number
): Promise<OriginalChapter | null> {
  const lang = originalLangOf(book);
  if (!lang) return null;

  const sources = await prisma.originalSource.findMany({
    where: { code: { in: [TEXT[lang], LEXICON[lang], MORPH[lang]] } },
  });
  const text = sources.find((s) => s.code === TEXT[lang]);
  if (!text) return null;

  const rows = await prisma.originalWord.findMany({
    where: { sourceId: text.id, book, chapter },
    orderBy: [{ verse: "asc" }, { position: "asc" }],
  });
  if (rows.length === 0) return null;

  const codes = new Set<string>();
  for (const r of rows)
    if (r.morph)
      for (const part of morphParts(r.morph, lang))
        (lang === "hbo" ? morphCandidates(part) : [part]).forEach((c) =>
          codes.add(c)
        );
  const morphSource = sources.find((s) => s.code === MORPH[lang]);
  const expansions = morphSource
    ? await prisma.morphCode.findMany({
        where: { sourceId: morphSource.id, code: { in: [...codes] } },
        select: { code: true, expansion: true },
      })
    : [];

  return {
    book,
    bookName: bookName(book, "en"),
    chapter,
    lang,
    dir: lang === "hbo" ? "rtl" : "ltr",
    source: credit(text),
    credits: sources.map(credit),
    words: rows.map((r) => ({
      verse: r.verse,
      position: r.position,
      text: r.text,
      translit: r.translit,
      gloss: r.gloss,
      strongs: r.strongs,
      lemma: r.lemma,
      morph: r.morph,
    })),
    // Keyed by the code as it appears on a word, whichever form matched.
    morphology: (() => {
      const found = new Map(expansions.map((e) => [e.code, e.expansion]));
      const out: Record<string, string> = {};
      for (const r of rows)
        if (r.morph)
          for (const part of morphParts(r.morph, lang)) {
            const hit = (lang === "hbo" ? morphCandidates(part) : [part])
              .map((c) => found.get(c))
              .find(Boolean);
            if (hit) out[part] = hit;
          }
      return out;
    })(),
  };
}

/** Lexicon entry for a Strong's number, falling back to the base number. */
export async function getLexicon(
  input: string
): Promise<LexiconResponse | null> {
  const strongs = normalizeStrongs(input);
  if (!strongs) return null;
  const lang = langOfStrongs(strongs);
  const source = await prisma.originalSource.findUnique({
    where: { code: LEXICON[lang] },
  });
  if (!source) return null;

  const entry =
    (await prisma.lexiconEntry.findUnique({
      where: { sourceId_strongs: { sourceId: source.id, strongs } },
    })) ??
    (await prisma.lexiconEntry.findFirst({
      where: {
        sourceId: source.id,
        strongs: { startsWith: baseStrongs(strongs) },
      },
      orderBy: { strongs: "asc" },
    }));
  if (!entry) return null;

  const occurrences = await prisma.originalWord.count({
    where: { strongs: entry.strongs },
  });
  return {
    strongs: entry.strongs,
    lang,
    lemma: entry.lemma,
    translit: entry.translit,
    morph: entry.morph,
    gloss: entry.gloss,
    definition: entry.definition,
    occurrences,
    source: credit(source),
  };
}

const ORDER = new Map(BOOKS.map((b) => [b.id, b.order]));

/** Where a word is used, in canon order, with the English verse beside it. */
export async function findOccurrences(
  input: string,
  { offset = 0, limit = 50 }: { offset?: number; limit?: number } = {}
): Promise<OccurrencesResponse | null> {
  const strongs = normalizeStrongs(input);
  if (!strongs) return null;

  const all = await prisma.originalWord.findMany({
    where: { strongs },
    select: { book: true, chapter: true, verse: true, text: true, gloss: true },
  });
  all.sort(
    (a, b) =>
      (ORDER.get(a.book) ?? 0) - (ORDER.get(b.book) ?? 0) ||
      a.chapter - b.chapter ||
      a.verse - b.verse
  );
  const page = all.slice(offset, offset + limit);

  const verses = page.length
    ? await prisma.verse.findMany({
        where: {
          chapter: {
            status: "PUBLISHED",
            version: { language: "en", status: "PUBLISHED" },
          },
          OR: page.map((p) => ({
            verse: p.verse,
            chapter: { book: p.book, chapter: p.chapter },
          })),
        },
        select: {
          verse: true,
          text: true,
          chapter: { select: { book: true, chapter: true } },
        },
      })
    : [];
  const textOf = new Map(
    verses.map((v) => [
      `${v.chapter.book}.${v.chapter.chapter}.${v.verse}`,
      v.text,
    ])
  );

  return {
    strongs,
    total: all.length,
    offset,
    results: page.map((p) => ({
      book: p.book,
      bookName: getBook(p.book) ? bookName(p.book, "en") : p.book,
      chapter: p.chapter,
      verse: p.verse,
      word: p.text,
      gloss: p.gloss,
      text: textOf.get(`${p.book}.${p.chapter}.${p.verse}`) ?? null,
      path: passagePath(
        { book: p.book, chapter: p.chapter, verseStart: p.verse },
        "en"
      ),
    })),
  };
}
