import { BOOKS, bookName } from "./canon";
import { formatReference } from "./reference";
import type { BookId, Lang, PassageRef } from "./types";

export const DEFAULT_SITE_URL = "https://ismaelsilva.org";

/** "(Rev 22:20, VBT)" / "(Jo 3:16-18, VBT)" */
export const cite = (ref: PassageRef, lang: Lang = "pt") =>
  `(${formatReference(ref, lang, true)}, VBT)`;

export const quoteWithCite = (
  text: string,
  ref: PassageRef,
  lang: Lang = "pt"
) => `"${text}" ${cite(ref, lang)}`;

/** URL-safe, language-specific slug: "Apocalipse" -> "apocalipse", "1 John" -> "1-john". */
export function bookSlug(book: BookId, lang: Lang): string {
  return bookName(book, lang)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** `/bible/{lang}/{book-slug}/{chapter}` plus `#v{verse}` when a verse is given. */
export function passagePath(ref: PassageRef, lang: Lang = "pt"): string {
  const base = `/bible/${lang}/${bookSlug(ref.book, lang)}/${ref.chapter}`;
  return ref.verseStart !== undefined ? `${base}#v${ref.verseStart}` : base;
}

export const passageUrl = (
  ref: PassageRef,
  lang: Lang = "pt",
  siteUrl: string = DEFAULT_SITE_URL
) => `${siteUrl}${passagePath(ref, lang)}`;

/** Inverse of `bookSlug`, for route params. */
export function resolveBookSlug(slug: string, lang: Lang): BookId | null {
  return BOOKS.find((b) => bookSlug(b.id, lang) === slug)?.id ?? null;
}
