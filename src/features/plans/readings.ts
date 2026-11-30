/** Turns a plan's reading text into passages that can be opened. */
import { getBook, resolveBook, type BookId } from "@/features/bible";

export interface ReadingPart {
  /** The text as written in the plan. */
  label: string;
  /** First chapter of the passage; null when the text isn't a passage. */
  ref: { book: BookId; chapter: number } | null;
}

/** Spellings in the plan data that the reference engine doesn't know. */
const ALIASES: [RegExp, string][] = [
  [/^II\s+III\s+John\b/, "2 John"],
  [/^III\s+/, "3 "],
  [/^II\s+/, "2 "],
  [/^I\s+/, "1 "],
  [/Cr[oô]n\b\.?/i, "Chronicles"],
  [/Apocal\b\.?/i, "Revelation"],
  [/^Deut\b\.?/i, "Deuteronomy"],
  [/Sam\b\.?/i, "Samuel"],
  [/\bCor\b\.?/, "Corinthians"],
  [/\bTes\b\.?/, "Thessalonians"],
  [/\bTim\b\.?/, "Timothy"],
  [/^Levit\b\.?/, "Leviticus"],
  [/^Prov[eé]rb\b\.?/, "Proverbs"],
  [/^Ecles\b\.?/, "Ecclesiastes"],
  [/^Song of Sol\b\.?/, "Song of Songs"],
  [/^Lament\b\.?/, "Lamentations"],
  [/^Habac\b\.?/, "Habakkuk"],
  [/^Sofon\b\.?/, "Zephaniah"],
  [/^Malaq\b\.?/, "Malachi"],
  [/^Filip\b\.?/, "Philippians"],
  [/^Colos\b\.?/, "Colossians"],
];

const normalizeBook = (name: string) =>
  ALIASES.reduce((s, [re, to]) => s.replace(re, to), name.trim()).trim();

// "<book> <chapter>…" where the book and the chapter are both optional.
const PART_RE =
  /^((?:(?:\d|I{1,3})\s+)?[\p{L}][\p{L}.\s]*?)?\s*(?:(\d{1,3})(?!\d).*)?$/u;

function chapterIn(book: BookId, chapter: number) {
  return chapter >= 1 && chapter <= getBook(book)!.chapters;
}

/**
 * "Psalms 7-8; Genesis 1" gives two passages. A part without a book ("20:1-5")
 * continues the previous one; a book without a chapter opens at chapter 1.
 */
export function parseReadings(text: string): ReadingPart[] {
  let previous: BookId | null = null;
  return text
    .split(/[;/]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((label) => {
      const none: ReadingPart = { label, ref: null };
      const m = label.replace(/\s*\([^)]*\)\s*$/, "").match(PART_RE);
      if (!m) return none;
      const [, name, digits] = m;
      let book = previous;
      if (name) {
        // "Psalms 13 and 16" parses as book "Psalms"; the rest is ignored.
        book = resolveBook(normalizeBook(name), "en");
      }
      if (!book) return none;
      previous = book;
      // One-chapter books are cited by verse ("Jude 3" is chapter 1).
      const chapter =
        getBook(book)!.chapters === 1 ? 1 : digits ? Number(digits) : 1;
      return chapterIn(book, chapter)
        ? { label, ref: { book, chapter } }
        : none;
    });
}
