export type Lang = "pt" | "en";

export const LANGS: readonly Lang[] = ["pt", "en"] as const;

/**
 * Languages the Veni app offers. The first release is English only: Portuguese
 * content stays in the database and the engine, and is switched on by adding
 * "pt" here.
 */
export const ENABLED_LANGS: readonly Lang[] = ["en"] as const;

/** Three-letter canonical book id (USFM-style), e.g. "GEN", "JHN", "REV". */
export type BookId = string;

export type Testament = "OT" | "NT";

export interface Book {
  id: BookId;
  /** 1-66, canonical Protestant order. */
  order: number;
  testament: Testament;
  chapters: number;
  names: Record<Lang, string>;
  abbr: Record<Lang, string>;
}

/** A chapter location. */
export interface ChapterRef {
  book: BookId;
  chapter: number;
}

/** A verse or verse range inside a chapter. `verseEnd` omitted = single verse. */
export interface PassageRef extends ChapterRef {
  verseStart?: number;
  verseEnd?: number;
}

/** Anything searchable: one verse of one translation. */
export interface SearchableVerse {
  book: BookId;
  chapter: number;
  verse: number;
  text: string;
  note?: string;
}
