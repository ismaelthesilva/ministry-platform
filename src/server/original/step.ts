import { getBook } from "@/features/bible";

/**
 * Parsers for STEP Bible data (https://github.com/STEPBible/STEPBible-Data),
 * licensed CC BY 4.0. Credit: "STEP Bible" (www.STEPBible.org), based on work
 * at Tyndale House Cambridge. Pure functions: no I/O, no database.
 */

export interface ParsedWord {
  book: string;
  chapter: number;
  verse: number;
  position: number;
  text: string;
  translit: string | null;
  gloss: string | null;
  strongs: string | null;
  lemma: string | null;
  morph: string | null;
}

export interface ParsedLexiconEntry {
  strongs: string;
  lemma: string;
  translit: string | null;
  morph: string | null;
  gloss: string | null;
  definition: string | null;
}

export interface ParsedMorph {
  code: string;
  expansion: string;
}

const REF = /^([1-3A-Za-z]{3})\.(\d+)\.(\d+)(?:[({[][^#]*)?#(\d+)=(\S+)$/;

function addWord(
  words: ParsedWord[],
  counters: Map<string, number>,
  w: Omit<ParsedWord, "position">
) {
  const key = `${w.book}.${w.chapter}.${w.verse}`;
  const position = (counters.get(key) ?? 0) + 1;
  counters.set(key, position);
  words.push({ ...w, position });
}

function bookId(code: string): string {
  const id = code.toUpperCase();
  if (!getBook(id)) throw new Error(`STEP: unknown book "${code}"`);
  return id;
}

/**
 * Greek NT. Keeps only words that appear in the SBLGNT (the "SBL" edition
 * marker). Spelling and punctuation are STEP's (NA28/THGNT based), not the
 * SBLGNT's own, so the result is "the SBLGNT wording as tagged by STEP".
 */
export function parseTagnt(text: string): ParsedWord[] {
  const words: ParsedWord[] = [];
  const counters = new Map<string, number>();
  for (const line of text.split(/\r?\n/)) {
    const c = line.split("\t");
    const m = REF.exec(c[0] ?? "");
    if (!m || c.length < 6) continue;
    const editions = (c[5] ?? "").split(/[+\s]+/);
    if (!editions.some((e) => e === "SBL")) continue;

    const greek = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(c[1] ?? "");
    const [strongs, morph] = (c[3] ?? "").split("=");
    const lemmaPart = (c[4] ?? "").split("=")[0]?.split(",")[0]?.trim();
    addWord(words, counters, {
      book: bookId(m[1]),
      chapter: Number(m[2]),
      verse: Number(m[3]),
      text: (greek ? greek[1] : c[1] ?? "").trim(),
      translit: greek ? greek[2].trim() : null,
      gloss: c[2]?.trim() || null,
      strongs: strongs?.trim() || null,
      lemma: lemmaPart || null,
      morph: morph?.trim() || null,
    });
  }
  return words;
}

/**
 * Hebrew OT (Westminster Leningrad Codex based). Keeps words typed "L…"
 * (the Leningrad text); ketiv/qere alternatives and other types are left out.
 */
export function parseTahot(text: string): ParsedWord[] {
  const words: ParsedWord[] = [];
  const counters = new Map<string, number>();
  for (const line of text.split(/\r?\n/)) {
    const c = line.split("\t");
    const m = REF.exec(c[0] ?? "");
    if (!m || c.length < 6) continue;
    if (!m[5].startsWith("L")) continue;

    const main = /\{([^}]+)\}/.exec(c[4] ?? "");
    const strongs = main
      ? main[1]
      : (c[4] ?? "").split(/[/\\]/).filter(Boolean).pop();
    const lemma = /\{[^=}]+=([^=}]+)=/.exec(c[11] ?? "");
    addWord(words, counters, {
      book: bookId(m[1]),
      chapter: Number(m[2]),
      verse: Number(m[3]),
      text: (c[1] ?? "").replace(/[/\\]/g, "").trim(),
      translit: (c[2] ?? "").replace(/[/\\]/g, "").trim() || null,
      gloss:
        (c[3] ?? "").replace(/\/\s*/g, " ").replace(/\s+/g, " ").trim() || null,
      strongs: strongs?.trim() || null,
      lemma: lemma?.[1].trim() || null,
      morph: c[5]?.trim() || null,
    });
  }
  return words;
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&nbsp;": " ",
  "&#39;": "'",
};

/** Lexicon definitions arrive as light HTML; store them as plain text. */
export function definitionToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|nbsp|#39);/g, (e) => ENTITIES[e] ?? e)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

/** TBESG / TBESH brief lexicons, keyed by disambiguated Strong's. */
export function parseLexicon(text: string): ParsedLexiconEntry[] {
  const out = new Map<string, ParsedLexiconEntry>();
  for (const line of text.split(/\r?\n/)) {
    const c = line.split("\t");
    if (c.length < 7 || !/^[GH]\d{4}/.test(c[0])) continue;
    const strongs = c[1].trim().split(/[\s=]/)[0];
    if (!/^[GH]\d{4}[A-Za-z]*$/.test(strongs) || out.has(strongs)) continue;
    out.set(strongs, {
      strongs,
      lemma: c[3].trim(),
      translit: c[4]?.trim() || null,
      morph: c[5]?.trim() || null,
      gloss: c[6]?.trim() || null,
      definition: c[7] ? definitionToText(c[7]) || null : null,
    });
  }
  return [...out.values()];
}

/** TEGMC / TEHMC: grammar code to "Function=Noun; Case=Nominative; …". */
export function parseMorphCodes(text: string): ParsedMorph[] {
  const out = new Map<string, ParsedMorph>();
  for (const line of text.split(/\r?\n/)) {
    const tab = line.indexOf("\t");
    if (tab < 1) continue;
    const code = line.slice(0, tab).trim();
    const expansion = line
      .slice(tab + 1)
      .split("\t")[0]
      .trim();
    if (
      !/^[A-Za-z0-9:+\-/ ]+$/.test(code) ||
      !expansion.startsWith("Function=")
    )
      continue;
    if (!out.has(code)) out.set(code, { code, expansion });
  }
  return [...out.values()];
}
