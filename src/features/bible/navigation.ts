import { BOOKS, getBook } from "./canon";
import type { ChapterRef } from "./types";

/** Next chapter, rolling into the next book. null after Revelation 22. */
export function nextChapter(ref: ChapterRef): ChapterRef | null {
  const book = getBook(ref.book);
  if (!book || ref.chapter < 1 || ref.chapter > book.chapters) return null;
  if (ref.chapter < book.chapters)
    return { book: ref.book, chapter: ref.chapter + 1 };
  const next = BOOKS[book.order]; // order is 1-based, so this is the following book
  return next ? { book: next.id, chapter: 1 } : null;
}

/** Previous chapter, rolling back into the previous book. null before Genesis 1. */
export function prevChapter(ref: ChapterRef): ChapterRef | null {
  const book = getBook(ref.book);
  if (!book || ref.chapter < 1 || ref.chapter > book.chapters) return null;
  if (ref.chapter > 1) return { book: ref.book, chapter: ref.chapter - 1 };
  const prev = BOOKS[book.order - 2];
  return prev ? { book: prev.id, chapter: prev.chapters } : null;
}

export function isValidChapter(ref: ChapterRef): boolean {
  const book = getBook(ref.book);
  return (
    !!book &&
    Number.isInteger(ref.chapter) &&
    ref.chapter >= 1 &&
    ref.chapter <= book.chapters
  );
}
