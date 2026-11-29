import { BOOKS, resolveBook } from "@/features/bible";
import type { ImportChapter, ImportData } from "./transform";

/**
 * Berean Standard Bible (public domain), as published at
 * https://bereanbible.com/bsb.txt : one line per verse, "Book C:V<TAB>text".
 * The file has no paragraph or poetry markup, so each verse becomes its own
 * paragraph. Verses the BSB leaves empty (e.g. Matthew 17:21, omitted in the
 * critical text) are skipped. Richer layout can come later from a structured source.
 */
export const BSB_URL = "https://bereanbible.com/bsb.txt";

const LINE = /^(.+?) (\d+):(\d+)\t(.+)$/;

export function parseBsb(
  text: string,
  { skip = [] as string[] }: { skip?: string[] } = {}
): ImportData {
  const chapters = new Map<string, ImportChapter>();
  const ids = new Map<string, string | null>();

  for (const raw of text.replace(/^﻿/, "").split(/\r?\n/)) {
    const m = LINE.exec(raw.replace(/[\u2028\u2029]/g, " ").trim());
    if (!m) continue; // title, licence line and column header
    const [, label, c, v, body] = m;
    if (!ids.has(label)) ids.set(label, resolveBook(label, "en"));
    const book = ids.get(label);
    if (!book) throw new Error(`BSB: unknown book "${label}"`);
    if (skip.includes(book)) continue;

    const chapter = Number(c);
    const verse = Number(v);
    const key = `${book}:${chapter}`;
    let ch = chapters.get(key);
    if (!ch) {
      ch = { book, chapter, headings: [], blocks: [], verses: [] };
      chapters.set(key, ch);
    }
    if (ch.verses.some((x) => x.verse === verse))
      throw new Error(`BSB ${label} ${chapter}: duplicate verse ${verse}`);
    const clean = body.trim();
    ch.verses.push({ verse, text: clean });
    ch.blocks.push({
      type: "paragraph",
      segments: [{ verse, text: clean, startsVerse: true }],
    });
  }

  // Every included book must be complete: chapters 1..N, each with verses.
  const order = new Map(BOOKS.map((b) => [b.id, b.order]));
  const list = [...chapters.values()].sort(
    (a, b) =>
      (order.get(a.book) ?? 0) - (order.get(b.book) ?? 0) ||
      a.chapter - b.chapter
  );
  for (const b of BOOKS) {
    if (skip.includes(b.id)) continue;
    const got = list.filter((c) => c.book === b.id).map((c) => c.chapter);
    const want = Array.from({ length: b.chapters }, (_, i) => i + 1);
    if (JSON.stringify(got) !== JSON.stringify(want))
      throw new Error(`BSB ${b.id}: expected chapters 1..${b.chapters}`);
  }
  for (const c of list) c.verses.sort((a, b) => a.verse - b.verse);

  return {
    version: {
      code: "BSB",
      name: "Berean Standard Bible",
      language: "en",
      version: "2023",
      sourceText: null,
      license: "Public domain",
      copyright:
        "The Holy Bible, Berean Standard Bible (BSB), dedicated to the public domain. bereanbible.com",
    },
    chapters: list,
  };
}
