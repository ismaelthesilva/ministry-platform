import type { BookId, SearchableVerse } from "./types";

export const DEFAULT_SEARCH_LIMIT = 50;

/** Lowercase and strip diacritics so "Jesus", "JESUS" and "Jesús" all match. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export interface SearchOptions {
  includeNotes?: boolean;
  limit?: number;
  /** Restrict to one book. */
  book?: BookId;
}

/** Split a query into normalized search words. */
export function searchTerms(query: string): string[] {
  return normalizeText(query)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

/**
 * Word search over verses, accent- and case-insensitive. Every word in the query
 * must appear in the verse (any order, any punctuation between). Results keep the
 * input order (canonical order if the input is canonical).
 */
export function searchVerses(
  verses: Iterable<SearchableVerse>,
  query: string,
  {
    includeNotes = false,
    limit = DEFAULT_SEARCH_LIMIT,
    book,
  }: SearchOptions = {}
): SearchableVerse[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const matches = (s: string) => {
    const n = normalizeText(s);
    return terms.every((t) => n.includes(t));
  };
  const out: SearchableVerse[] = [];
  for (const v of verses) {
    if (book && v.book !== book) continue;
    const hit =
      matches(v.text) || (includeNotes && v.note ? matches(v.note) : false);
    if (hit) {
      out.push(v);
      if (out.length >= limit) break;
    }
  }
  return out;
}
