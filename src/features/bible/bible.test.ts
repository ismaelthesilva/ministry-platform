import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import {
  BOOKS,
  getBook,
  parseReference,
  formatReference,
  formatVerses,
  verseRuns,
  resolveBook,
  nextChapter,
  prevChapter,
  isValidChapter,
  searchVerses,
  cite,
  quoteWithCite,
  bookSlug,
  resolveBookSlug,
  passagePath,
  passageUrl,
  type SearchableVerse,
} from "./index";

describe("canon", () => {
  it("has 66 books in order, 39 OT and 27 NT", () => {
    expect(BOOKS).toHaveLength(66);
    expect(BOOKS.map((b) => b.order)).toEqual(
      Array.from({ length: 66 }, (_, i) => i + 1)
    );
    expect(BOOKS.filter((b) => b.testament === "OT")).toHaveLength(39);
    expect(BOOKS.filter((b) => b.testament === "NT")).toHaveLength(27);
  });

  it("has 1189 chapters in total", () => {
    expect(BOOKS.reduce((n, b) => n + b.chapters, 0)).toBe(1189);
  });

  it("has unique ids", () => {
    expect(new Set(BOOKS.map((b) => b.id)).size).toBe(66);
  });

  it("starts at Genesis and ends at Revelation (22 chapters)", () => {
    expect(BOOKS[0].id).toBe("GEN");
    expect(getBook("REV")).toMatchObject({ order: 66, chapters: 22 });
    expect(getBook("REV")?.names).toEqual({
      pt: "Apocalipse",
      en: "Revelation",
    });
  });
});

describe("resolveBook", () => {
  it("resolves PT and EN names and abbreviations", () => {
    expect(resolveBook("Apocalipse", "pt")).toBe("REV");
    expect(resolveBook("Ap", "pt")).toBe("REV");
    expect(resolveBook("rev.", "en")).toBe("REV");
    expect(resolveBook("1 Coríntios", "pt")).toBe("1CO");
    expect(resolveBook("1Co", "pt")).toBe("1CO");
    expect(resolveBook("1 Cor", "en")).toBe("1CO");
  });

  it("is accent-insensitive", () => {
    expect(resolveBook("Genesis", "pt")).toBe("GEN");
    expect(resolveBook("Joao", "pt")).toBe("JHN");
  });

  it("keeps Jó and João apart in Portuguese", () => {
    expect(resolveBook("Jó", "pt")).toBe("JOB");
    expect(resolveBook("Jo", "pt")).toBe("JHN");
  });

  it("uses the language to settle 'Jn'", () => {
    expect(resolveBook("Jn", "pt")).toBe("JON");
    expect(resolveBook("Jn", "en")).toBe("JHN");
  });

  it("falls back to the other language", () => {
    expect(resolveBook("Revelation", "pt")).toBe("REV");
    expect(resolveBook("Apocalipse", "en")).toBe("REV");
  });

  it("returns null for unknown names", () => {
    expect(resolveBook("Senhor", "pt")).toBeNull();
  });
});

describe("parseReference", () => {
  it("parses a verse", () => {
    expect(parseReference("João 3:16")).toEqual({
      book: "JHN",
      chapter: 3,
      verseStart: 16,
    });
  });

  it("parses a verse range", () => {
    expect(parseReference("Rev 1:1-3", { lang: "en" })).toEqual({
      book: "REV",
      chapter: 1,
      verseStart: 1,
      verseEnd: 3,
    });
  });

  it("parses a whole chapter", () => {
    expect(parseReference("Sl 23")).toEqual({ book: "PSA", chapter: 23 });
  });

  it("parses numbered books with or without spaces", () => {
    expect(parseReference("1 Co 13:4")).toMatchObject({
      book: "1CO",
      chapter: 13,
    });
    expect(parseReference("1Co 13")).toMatchObject({
      book: "1CO",
      chapter: 13,
    });
    expect(parseReference("1 Corinthians 13:4-7", { lang: "en" })).toEqual({
      book: "1CO",
      chapter: 13,
      verseStart: 4,
      verseEnd: 7,
    });
  });

  it("accepts '.' and ',' as chapter/verse separators and en dash ranges", () => {
    expect(parseReference("Jo 3,16")).toMatchObject({
      chapter: 3,
      verseStart: 16,
    });
    expect(parseReference("Jo 3.16–18")).toMatchObject({ verseEnd: 18 });
  });

  it("uses defaultBook when no book is typed", () => {
    expect(parseReference("13:3", { defaultBook: "REV" })).toEqual({
      book: "REV",
      chapter: 13,
      verseStart: 3,
    });
    expect(parseReference("13:3")).toBeNull();
  });

  it("collapses a range whose ends are equal", () => {
    expect(parseReference("Jo 3:16-16")).toEqual({
      book: "JHN",
      chapter: 3,
      verseStart: 16,
    });
  });

  it("rejects bad input", () => {
    expect(parseReference("Senhor")).toBeNull();
    expect(parseReference("")).toBeNull();
    expect(parseReference("Ap 23")).toBeNull(); // Revelation has 22 chapters
    expect(parseReference("Ap 0")).toBeNull();
    expect(parseReference("Jo 3:0")).toBeNull();
    expect(parseReference("Jo 3:16-10")).toBeNull();
    expect(parseReference("Obadias 2")).toBeNull(); // Obadiah has 1 chapter
  });
});

describe("formatReference", () => {
  it("formats in each language", () => {
    const ref = { book: "JHN", chapter: 3, verseStart: 16, verseEnd: 18 };
    expect(formatReference(ref, "pt")).toBe("João 3:16-18");
    expect(formatReference(ref, "en")).toBe("John 3:16-18");
    expect(formatReference(ref, "pt", true)).toBe("Jo 3:16-18");
  });

  it("formats a chapter and a single verse", () => {
    expect(formatReference({ book: "PSA", chapter: 23 }, "en")).toBe(
      "Psalms 23"
    );
    expect(
      formatReference({ book: "REV", chapter: 22, verseStart: 20 }, "pt")
    ).toBe("Apocalipse 22:20");
  });

  it("round-trips through parseReference", () => {
    const ref = { book: "1CO", chapter: 13, verseStart: 4, verseEnd: 7 };
    expect(parseReference(formatReference(ref, "pt"), { lang: "pt" })).toEqual(
      ref
    );
    expect(parseReference(formatReference(ref, "en"), { lang: "en" })).toEqual(
      ref
    );
  });
});

describe("navigation", () => {
  it("moves within a book", () => {
    expect(nextChapter({ book: "JHN", chapter: 3 })).toEqual({
      book: "JHN",
      chapter: 4,
    });
    expect(prevChapter({ book: "JHN", chapter: 3 })).toEqual({
      book: "JHN",
      chapter: 2,
    });
  });

  it("rolls over book boundaries", () => {
    expect(nextChapter({ book: "GEN", chapter: 50 })).toEqual({
      book: "EXO",
      chapter: 1,
    });
    expect(prevChapter({ book: "EXO", chapter: 1 })).toEqual({
      book: "GEN",
      chapter: 50,
    });
    expect(nextChapter({ book: "MAL", chapter: 4 })).toEqual({
      book: "MAT",
      chapter: 1,
    });
    expect(prevChapter({ book: "MAT", chapter: 1 })).toEqual({
      book: "MAL",
      chapter: 4,
    });
  });

  it("stops at the ends of the Bible", () => {
    expect(prevChapter({ book: "GEN", chapter: 1 })).toBeNull();
    expect(nextChapter({ book: "REV", chapter: 22 })).toBeNull();
  });

  it("returns null for invalid locations", () => {
    expect(nextChapter({ book: "XXX", chapter: 1 })).toBeNull();
    expect(nextChapter({ book: "REV", chapter: 99 })).toBeNull();
  });

  it("walks the whole Bible forward in exactly 1189 steps", () => {
    let ref = { book: "GEN", chapter: 1 } as ReturnType<typeof nextChapter>;
    let count = 1;
    while ((ref = nextChapter(ref!))) count++;
    expect(count).toBe(1189);
  });

  it("validates chapters", () => {
    expect(isValidChapter({ book: "REV", chapter: 22 })).toBe(true);
    expect(isValidChapter({ book: "REV", chapter: 23 })).toBe(false);
    expect(isValidChapter({ book: "REV", chapter: 1.5 })).toBe(false);
  });
});

describe("searchVerses", () => {
  const verses: SearchableVerse[] = [
    { book: "JHN", chapter: 3, verse: 16, text: "Porque Deus amou o mundo" },
    {
      book: "REV",
      chapter: 22,
      verse: 20,
      text: "Vem, Senhor Jesus.",
      note: "Última oração",
    },
    { book: "REV", chapter: 1, verse: 1, text: "Revelação de JESUS Cristo" },
  ];

  it("is accent- and case-insensitive", () => {
    expect(searchVerses(verses, "senhor JESUS")).toHaveLength(1);
    expect(searchVerses(verses, "revelacao")).toHaveLength(1);
  });

  it("only searches notes when asked", () => {
    expect(searchVerses(verses, "ultima")).toHaveLength(0);
    expect(searchVerses(verses, "ultima", { includeNotes: true })).toHaveLength(
      1
    );
  });

  it("filters by book and respects the limit", () => {
    expect(searchVerses(verses, "jesus", { book: "REV" })).toHaveLength(2);
    expect(searchVerses(verses, "jesus", { limit: 1 })).toHaveLength(1);
  });

  it("matches all words in any order, ignoring punctuation", () => {
    expect(searchVerses(verses, "vem senhor")).toHaveLength(1); // "Vem, Senhor Jesus."
    expect(searchVerses(verses, "jesus senhor")).toHaveLength(1);
    expect(searchVerses(verses, "senhor amou")).toHaveLength(0); // words never share a verse
  });

  it("returns nothing for an empty query", () => {
    expect(searchVerses(verses, "  ")).toHaveLength(0);
  });
});

describe("cite and URLs", () => {
  it("cites a passage", () => {
    expect(cite({ book: "REV", chapter: 22, verseStart: 20 }, "en")).toBe(
      "(Rev 22:20, VBT)"
    );
    expect(cite({ book: "REV", chapter: 22, verseStart: 20 })).toBe(
      "(Ap 22:20, VBT)"
    );
  });

  it("quotes with a citation", () => {
    expect(
      quoteWithCite("Vem, Senhor Jesus.", {
        book: "REV",
        chapter: 22,
        verseStart: 20,
      })
    ).toBe('"Vem, Senhor Jesus." (Ap 22:20, VBT)');
  });

  it("builds slugs and paths, and resolves slugs back", () => {
    expect(bookSlug("REV", "pt")).toBe("apocalipse");
    expect(bookSlug("1JN", "en")).toBe("1-john");
    expect(bookSlug("SNG", "en")).toBe("song-of-solomon");
    expect(resolveBookSlug("apocalipse", "pt")).toBe("REV");
    expect(resolveBookSlug("revelation", "pt")).toBeNull();
    expect(
      passagePath({ book: "REV", chapter: 22, verseStart: 20 }, "en")
    ).toBe("/bible/en/revelation/22#v20");
    expect(passagePath({ book: "REV", chapter: 22 }, "pt")).toBe(
      "/bible/pt/apocalipse/22"
    );
    expect(
      passageUrl({ book: "REV", chapter: 1 }, "en", "https://x.test")
    ).toBe("https://x.test/bible/en/revelation/1");
  });

  it("has a unique slug per book in each language", () => {
    for (const lang of ["pt", "en"] as const) {
      expect(new Set(BOOKS.map((b) => bookSlug(b.id, lang))).size).toBe(66);
    }
  });
});

describe("against the real Revelation content", () => {
  const root = path.resolve(__dirname, "../../..");
  for (const [lang, file] of [
    ["pt", "revelation.json"],
    ["en", "revelation.en.json"],
  ] as const) {
    it(`${lang}: has Revelation's 22 chapters and finds 22:20`, () => {
      const book = JSON.parse(
        fs.readFileSync(path.join(root, "src/content/vbt", file), "utf8")
      );
      expect(book.chapters).toHaveLength(getBook("REV")!.chapters);
      const verses: SearchableVerse[] = book.chapters.flatMap(
        (c: { chapter: number; verses: { verse: number; text: string }[] }) =>
          c.verses.map((v) => ({
            book: "REV",
            chapter: c.chapter,
            verse: v.verse,
            text: v.text,
          }))
      );
      const hits = searchVerses(
        verses,
        lang === "pt" ? "senhor jesus" : "lord jesus"
      );
      expect(hits.some((h) => h.chapter === 22 && h.verse === 20)).toBe(true);
    });
  }
});

describe("verse selections", () => {
  it("groups consecutive verses into runs", () => {
    expect(verseRuns([23, 20, 21, 20])).toEqual([
      [20, 21],
      [23, 23],
    ]);
    expect(verseRuns([])).toEqual([]);
  });

  it("formats a selection", () => {
    expect(formatVerses("REV", 22, [20], "pt", true)).toBe("Ap 22:20");
    expect(formatVerses("REV", 22, [21, 20, 23], "en", true)).toBe(
      "Rev 22:20-21, 23"
    );
    expect(formatVerses("JHN", 3, [], "pt")).toBe("João 3");
  });
});

import {
  baseStrongs,
  expansionPairs,
  morphCandidates,
  morphParts,
  normalizeStrongs,
  originalLangOf,
} from "./original";

describe("original-language helpers", () => {
  it("picks Greek for the NT and Hebrew for the OT", () => {
    expect(originalLangOf("REV")).toBe("grc");
    expect(originalLangOf("GEN")).toBe("hbo");
    expect(originalLangOf("XXX")).toBeNull();
  });
  it("normalizes Strong's numbers", () => {
    expect(normalizeStrongs("g976")).toBe("G0976");
    expect(normalizeStrongs("H7225g")).toBe("H7225G");
    expect(normalizeStrongs("G12345")).toBeNull();
    expect(normalizeStrongs("hello")).toBeNull();
  });
  it("derives the base Strong's number", () => {
    expect(baseStrongs("G2424G")).toBe("G2424");
    expect(baseStrongs("H0853")).toBe("H0853");
  });
  it("splits Hebrew grammar with prefixes", () => {
    expect(morphParts("HR/Ncfsa", "hbo")).toEqual(["HR", "HNcfsa"]);
    expect(morphParts("HTd/Ncmpa", "hbo")).toEqual(["HTd", "HNcmpa"]);
    expect(morphParts("HVqp3ms", "hbo")).toEqual(["HVqp3ms"]);
    expect(morphParts("N-NSF", "grc")).toEqual(["N-NSF"]);
    expect(morphParts("P-1NS + G2532", "grc")).toEqual(["P-1NS"]);
    expect(morphCandidates("Aamsa")).toEqual(["Aamsa", "HAamsa"]);
    expect(morphCandidates("HVqp3ms")).toEqual(["HVqp3ms"]);
  });
  it("reads expansions into label/value pairs", () => {
    expect(
      expansionPairs(
        "Function=Verb ; Stem=Qal (hence Action=Simple; Voice=Active); Person=Third"
      )
    ).toEqual([
      ["Function", "Verb"],
      ["Stem", "Qal"],
      ["Person", "Third"],
    ]);
  });
});

import {
  GROUPS,
  GROUP_ORDER,
  literatureOf,
  secondaryLiteratureOf,
} from "./literature";

describe("literature groups", () => {
  it("covers all 66 books with sequential, unique orders 1-66", () => {
    expect(BOOKS).toHaveLength(66);
    expect(BOOKS.map((b) => b.order)).toEqual(
      Array.from({ length: 66 }, (_, i) => i + 1)
    );
    expect(new Set(BOOKS.map((b) => b.id)).size).toBe(66);
  });

  it("keeps the canonical sequence from Genesis to Revelation", () => {
    const names = BOOKS.map((b) => b.names.en);
    expect(names.slice(0, 5)).toEqual([
      "Genesis",
      "Exodus",
      "Leviticus",
      "Numbers",
      "Deuteronomy",
    ]);
    expect(names[38]).toBe("Malachi");
    expect(names[39]).toBe("Matthew");
    expect(names[65]).toBe("Revelation");
  });

  it("gives every book a valid group", () => {
    for (const b of BOOKS) {
      const g = literatureOf(b.id);
      expect(g, b.id).toBeDefined();
      expect(GROUP_ORDER).toContain(g);
    }
  });

  it("matches the agreed group sizes and members", () => {
    const names = (g: string) =>
      BOOKS.filter((b) => literatureOf(b.id) === g).map((b) => b.names.en);
    expect(names("law")).toEqual([
      "Exodus",
      "Leviticus",
      "Numbers",
      "Deuteronomy",
    ]);
    expect(names("wisdom")).toEqual(["Job", "Proverbs", "Ecclesiastes"]);
    expect(names("poetic")).toEqual([
      "Psalms",
      "Song of Solomon",
      "Lamentations",
    ]);
    expect(names("apocalyptic")).toEqual(["Daniel", "Revelation"]);
    expect(names("historical")).toHaveLength(18);
    expect(names("historical")[0]).toBe("Genesis");
    expect(names("historical").slice(-5)).toEqual([
      "Matthew",
      "Mark",
      "Luke",
      "John",
      "Acts",
    ]);
    expect(names("prophetic")).toHaveLength(15);
    expect(names("epistles")).toHaveLength(21);
    expect(names("epistles")[0]).toBe("Romans");
    expect(names("epistles").slice(-1)).toEqual(["Jude"]);
  });

  it("gives Exodus a secondary historical group and nothing else", () => {
    expect(secondaryLiteratureOf("EXO")).toBe("historical");
    expect(
      BOOKS.filter((b) => secondaryLiteratureOf(b.id)).map((b) => b.id)
    ).toEqual(["EXO"]);
  });

  it("describes every group in both languages", () => {
    for (const id of GROUP_ORDER) {
      const g = GROUPS[id];
      expect(g.name.en && g.name.pt).toBeTruthy();
      expect(g.shortPurpose.en && g.shortPurpose.pt).toBeTruthy();
      expect(g.howToRead.en && g.howToRead.pt).toBeTruthy();
      expect(g.exampleBooks.length).toBeGreaterThan(0);
    }
  });
});
