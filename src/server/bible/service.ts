import "server-only";
import prisma from "@/lib/prisma";
import {
  BOOKS,
  bookAbbr,
  bookName,
  bookSlug,
  getBook,
  nextChapter,
  passagePath,
  prevChapter,
  resolveBook,
  resolveBookSlug,
  searchVerses,
  type BookId,
  type Lang,
  type SearchableVerse,
} from "@/features/bible";
import type { BooksResponse, ChapterResponse, SearchResponse } from "./schemas";

/** Accepts a localized slug ("apocalipse"), a canonical id ("REV") or an abbreviation. */
export function resolveBookParam(param: string, lang: Lang): BookId | null {
  const decoded = decodeURIComponent(param);
  return (
    resolveBookSlug(decoded.toLowerCase(), lang) ??
    (getBook(decoded.toUpperCase()) ? decoded.toUpperCase() : null) ??
    resolveBook(decoded, lang)
  );
}

const PUBLISHED = { status: "PUBLISHED" as const };

/** Only published chapters of a published version are ever returned. */
export async function getChapter(
  lang: Lang,
  book: BookId,
  chapter: number
): Promise<ChapterResponse | null> {
  const row = await prisma.chapter.findFirst({
    where: {
      book,
      chapter,
      ...PUBLISHED,
      version: { language: lang, ...PUBLISHED },
    },
    include: {
      version: true,
      verses: { orderBy: { verse: "asc" } },
    },
  });
  if (!row) return null;

  return {
    lang,
    book,
    bookName: bookName(book, lang),
    chapter,
    version: {
      code: row.version.code,
      name: row.version.name,
      version: row.version.version,
      license: row.version.license,
      copyright: row.version.copyright,
      sourceText: row.version.sourceText,
    },
    headings: row.headings as ChapterResponse["headings"],
    blocks: row.blocks as ChapterResponse["blocks"],
    verses: row.verses.map((v) => ({
      verse: v.verse,
      text: v.text,
      ...(v.note ? { note: v.note } : {}),
    })),
    prev: prevChapter({ book, chapter }),
    next: nextChapter({ book, chapter }),
  };
}

/** Cheap existence check, used to enable the language switch. */
export async function hasChapter(
  lang: Lang,
  book: BookId,
  chapter: number
): Promise<boolean> {
  const n = await prisma.chapter.count({
    where: {
      book,
      chapter,
      ...PUBLISHED,
      version: { language: lang, ...PUBLISHED },
    },
  });
  return n > 0;
}

/** Books that have at least one published chapter in this language. */
export async function listBooks(lang: Lang): Promise<BooksResponse> {
  const rows = await prisma.chapter.findMany({
    where: { ...PUBLISHED, version: { language: lang, ...PUBLISHED } },
    select: { book: true, chapter: true },
    orderBy: { chapter: "asc" },
  });
  const byBook = new Map<string, number[]>();
  for (const r of rows)
    byBook.set(r.book, [...(byBook.get(r.book) ?? []), r.chapter]);

  return {
    lang,
    books: BOOKS.filter((b) => byBook.has(b.id)).map((b) => ({
      id: b.id,
      slug: bookSlug(b.id, lang),
      name: bookName(b.id, lang),
      abbr: bookAbbr(b.id, lang),
      testament: b.testament,
      chapters: byBook.get(b.id)!,
      totalChapters: b.chapters,
    })),
  };
}

const CACHE_MS = 10 * 60 * 1000;
const verseCache = new Map<
  Lang,
  { at: number; verses: Promise<SearchableVerse[]> }
>();

/** Published verses of a language in canon order, cached briefly per instance. */
function loadVerses(lang: Lang): Promise<SearchableVerse[]> {
  const hit = verseCache.get(lang);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.verses;

  const verses = prisma.verse
    .findMany({
      where: {
        chapter: { ...PUBLISHED, version: { language: lang, ...PUBLISHED } },
      },
      select: {
        verse: true,
        text: true,
        note: true,
        chapter: { select: { book: true, chapter: true } },
      },
    })
    .then((rows) => {
      const order = new Map(BOOKS.map((b) => [b.id, b.order]));
      return rows
        .map((r) => ({
          book: r.chapter.book,
          chapter: r.chapter.chapter,
          verse: r.verse,
          text: r.text,
          note: r.note ?? undefined,
        }))
        .sort(
          (a, b) =>
            (order.get(a.book) ?? 0) - (order.get(b.book) ?? 0) ||
            a.chapter - b.chapter ||
            a.verse - b.verse
        );
    });
  verseCache.set(lang, { at: Date.now(), verses });
  // Do not cache failures.
  verses.catch(() => verseCache.delete(lang));
  return verses;
}

/**
 * Verse search over published text, using the accent-insensitive engine on the
 * cached verses. Move to Postgres full-text search if the cache gets too large
 * or when more translations per language are published.
 */
export async function search(
  lang: Lang,
  query: string,
  opts: { book?: BookId; includeNotes?: boolean } = {}
): Promise<SearchResponse> {
  const all = await loadVerses(lang);
  const verses = opts.book ? all.filter((v) => v.book === opts.book) : all;

  const hits = searchVerses(verses, query, { includeNotes: opts.includeNotes });
  return {
    lang,
    query,
    results: hits.map((h) => ({
      ...h,
      bookName: bookName(h.book, lang),
      path: passagePath(
        { book: h.book, chapter: h.chapter, verseStart: h.verse },
        lang
      ),
    })),
  };
}
