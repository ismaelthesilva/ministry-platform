import { BOOKS, getBook } from "./canon";
import type { BookId, Lang, PassageRef } from "./types";

/** Extra spellings people actually type. Registered per language. */
const EXTRA: Record<Lang, Record<BookId, string[]>> = {
  pt: {
    PSA: ["Salmo", "Sal"],
    SNG: ["Cantares", "Cântico dos Cânticos", "Cantico"],
    REV: ["Apoc", "Apocalipse de João"],
    JHN: ["Joao"],
    GEN: ["Gên"],
  },
  en: {
    PSA: ["Psalm", "Pslm", "Pss"],
    SNG: ["Song of Songs", "Canticles", "SOS"],
    REV: ["Revelations", "Apocalypse"],
    JHN: ["Jn"],
    MAT: ["Mt"],
    MRK: ["Mk"],
    LUK: ["Lk"],
    GEN: ["Gn"],
    EXO: ["Ex"],
  },
};

/** lowercase, no spaces or dots; keeps accents (so "Jó" differs from "Jo"). */
const exactKey = (s: string) => s.toLowerCase().replace(/[\s.]/g, "");

/** same, with diacritics removed. */
const looseKey = (s: string) =>
  exactKey(s)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

type Index = { exact: Map<string, BookId>; loose: Map<string, BookId> };

function buildIndex(lang: Lang): Index {
  const exact = new Map<string, BookId>();
  const loose = new Map<string, BookId>();
  const add = (label: string, id: BookId) => {
    if (!exact.has(exactKey(label))) exact.set(exactKey(label), id);
    if (!loose.has(looseKey(label))) loose.set(looseKey(label), id);
  };
  // Names and abbreviations first so they win over extras on collisions.
  for (const b of BOOKS) {
    add(b.names[lang], b.id);
    add(b.abbr[lang], b.id);
  }
  for (const [id, labels] of Object.entries(EXTRA[lang])) {
    for (const l of labels) add(l, id);
  }
  return { exact, loose };
}

const INDEX: Record<Lang, Index> = {
  pt: buildIndex("pt"),
  en: buildIndex("en"),
};

/**
 * Resolve a typed book name or abbreviation to a book id.
 * Tries the preferred language first, then the other one.
 */
export function resolveBook(label: string, lang: Lang = "pt"): BookId | null {
  const other: Lang = lang === "pt" ? "en" : "pt";
  const ex = exactKey(label);
  const lo = looseKey(label);
  return (
    INDEX[lang].exact.get(ex) ??
    INDEX[lang].loose.get(lo) ??
    INDEX[other].exact.get(ex) ??
    INDEX[other].loose.get(lo) ??
    null
  );
}

export interface ParseOptions {
  lang?: Lang;
  /** Used when the query has no book, e.g. "13:3" while reading Revelation. */
  defaultBook?: BookId;
}

const REF_RE =
  /^(.*?)\s*(\d{1,3})(?:\s*[:.,]\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?)?$/;

/**
 * Parse "João 3:16", "Rev 1:1-3", "1 Co 13", "Jn 1", or "13:3" (with defaultBook).
 * Returns null when it isn't a valid reference. Chapter/verse order and chapter
 * count are validated; verse counts are not (the engine has no verse table).
 */
export function parseReference(
  query: string,
  { lang = "pt", defaultBook }: ParseOptions = {}
): PassageRef | null {
  const m = query.trim().match(REF_RE);
  if (!m) return null;
  const [, rawBook, ch, vs, ve] = m;

  const book = rawBook ? resolveBook(rawBook, lang) : defaultBook ?? null;
  if (!book) return null;

  const chapter = Number(ch);
  const info = getBook(book);
  if (!info || chapter < 1 || chapter > info.chapters) return null;

  if (vs === undefined) return { book, chapter };

  const verseStart = Number(vs);
  if (verseStart < 1) return null;
  if (ve === undefined) return { book, chapter, verseStart };

  const verseEnd = Number(ve);
  if (verseEnd < verseStart) return null;
  return verseEnd === verseStart
    ? { book, chapter, verseStart }
    : { book, chapter, verseStart, verseEnd };
}

/** "João 3:16-18" / "John 3:16-18"; set `abbreviated` for "Jo 3:16-18". */
export function formatReference(
  ref: PassageRef,
  lang: Lang = "pt",
  abbreviated = false
): string {
  const info = getBook(ref.book);
  const name = info
    ? abbreviated
      ? info.abbr[lang]
      : info.names[lang]
    : ref.book;
  let out = `${name} ${ref.chapter}`;
  if (ref.verseStart !== undefined) {
    out += `:${ref.verseStart}`;
    if (ref.verseEnd !== undefined && ref.verseEnd !== ref.verseStart) {
      out += `-${ref.verseEnd}`;
    }
  }
  return out;
}

/** Group verse numbers into consecutive runs: [20,21,23] -> [[20,21],[23]]. */
export function verseRuns(verses: number[]): [number, number][] {
  const sorted = [...new Set(verses)].sort((a, b) => a - b);
  const runs: [number, number][] = [];
  for (const v of sorted) {
    const last = runs[runs.length - 1];
    if (last && v === last[1] + 1) last[1] = v;
    else runs.push([v, v]);
  }
  return runs;
}

/** "Ap 22:20-21, 23" for a set of selected verses in one chapter. */
export function formatVerses(
  book: BookId,
  chapter: number,
  verses: number[],
  lang: Lang = "pt",
  abbreviated = false
): string {
  const runs = verseRuns(verses);
  if (runs.length === 0)
    return formatReference({ book, chapter }, lang, abbreviated);
  const [first, ...rest] = runs;
  const head = formatReference(
    { book, chapter, verseStart: first[0], verseEnd: first[1] },
    lang,
    abbreviated
  );
  return [head, ...rest.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`))].join(
    ", "
  );
}
