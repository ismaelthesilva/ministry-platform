import type { Book, BookId, Lang } from "./types";

type Row = [
  id: BookId,
  chapters: number,
  ptName: string,
  ptAbbr: string,
  enName: string,
  enAbbr: string
];

const OT: Row[] = [
  ["GEN", 50, "Gênesis", "Gn", "Genesis", "Gen"],
  ["EXO", 40, "Êxodo", "Êx", "Exodus", "Exod"],
  ["LEV", 27, "Levítico", "Lv", "Leviticus", "Lev"],
  ["NUM", 36, "Números", "Nm", "Numbers", "Num"],
  ["DEU", 34, "Deuteronômio", "Dt", "Deuteronomy", "Deut"],
  ["JOS", 24, "Josué", "Js", "Joshua", "Josh"],
  ["JDG", 21, "Juízes", "Jz", "Judges", "Judg"],
  ["RUT", 4, "Rute", "Rt", "Ruth", "Ruth"],
  ["1SA", 31, "1 Samuel", "1Sm", "1 Samuel", "1 Sam"],
  ["2SA", 24, "2 Samuel", "2Sm", "2 Samuel", "2 Sam"],
  ["1KI", 22, "1 Reis", "1Rs", "1 Kings", "1 Kgs"],
  ["2KI", 25, "2 Reis", "2Rs", "2 Kings", "2 Kgs"],
  ["1CH", 29, "1 Crônicas", "1Cr", "1 Chronicles", "1 Chr"],
  ["2CH", 36, "2 Crônicas", "2Cr", "2 Chronicles", "2 Chr"],
  ["EZR", 10, "Esdras", "Ed", "Ezra", "Ezra"],
  ["NEH", 13, "Neemias", "Ne", "Nehemiah", "Neh"],
  ["EST", 10, "Ester", "Et", "Esther", "Esth"],
  ["JOB", 42, "Jó", "Jó", "Job", "Job"],
  ["PSA", 150, "Salmos", "Sl", "Psalms", "Ps"],
  ["PRO", 31, "Provérbios", "Pv", "Proverbs", "Prov"],
  ["ECC", 12, "Eclesiastes", "Ec", "Ecclesiastes", "Eccl"],
  ["SNG", 8, "Cantares de Salomão", "Ct", "Song of Solomon", "Song"],
  ["ISA", 66, "Isaías", "Is", "Isaiah", "Isa"],
  ["JER", 52, "Jeremias", "Jr", "Jeremiah", "Jer"],
  ["LAM", 5, "Lamentações", "Lm", "Lamentations", "Lam"],
  ["EZK", 48, "Ezequiel", "Ez", "Ezekiel", "Ezek"],
  ["DAN", 12, "Daniel", "Dn", "Daniel", "Dan"],
  ["HOS", 14, "Oseias", "Os", "Hosea", "Hos"],
  ["JOL", 3, "Joel", "Jl", "Joel", "Joel"],
  ["AMO", 9, "Amós", "Am", "Amos", "Amos"],
  ["OBA", 1, "Obadias", "Ob", "Obadiah", "Obad"],
  ["JON", 4, "Jonas", "Jn", "Jonah", "Jonah"],
  ["MIC", 7, "Miqueias", "Mq", "Micah", "Mic"],
  ["NAM", 3, "Naum", "Na", "Nahum", "Nah"],
  ["HAB", 3, "Habacuque", "Hc", "Habakkuk", "Hab"],
  ["ZEP", 3, "Sofonias", "Sf", "Zephaniah", "Zeph"],
  ["HAG", 2, "Ageu", "Ag", "Haggai", "Hag"],
  ["ZEC", 14, "Zacarias", "Zc", "Zechariah", "Zech"],
  ["MAL", 4, "Malaquias", "Ml", "Malachi", "Mal"],
];

const NT: Row[] = [
  ["MAT", 28, "Mateus", "Mt", "Matthew", "Matt"],
  ["MRK", 16, "Marcos", "Mc", "Mark", "Mark"],
  ["LUK", 24, "Lucas", "Lc", "Luke", "Luke"],
  ["JHN", 21, "João", "Jo", "John", "John"],
  ["ACT", 28, "Atos", "At", "Acts", "Acts"],
  ["ROM", 16, "Romanos", "Rm", "Romans", "Rom"],
  ["1CO", 16, "1 Coríntios", "1Co", "1 Corinthians", "1 Cor"],
  ["2CO", 13, "2 Coríntios", "2Co", "2 Corinthians", "2 Cor"],
  ["GAL", 6, "Gálatas", "Gl", "Galatians", "Gal"],
  ["EPH", 6, "Efésios", "Ef", "Ephesians", "Eph"],
  ["PHP", 4, "Filipenses", "Fp", "Philippians", "Phil"],
  ["COL", 4, "Colossenses", "Cl", "Colossians", "Col"],
  ["1TH", 5, "1 Tessalonicenses", "1Ts", "1 Thessalonians", "1 Thess"],
  ["2TH", 3, "2 Tessalonicenses", "2Ts", "2 Thessalonians", "2 Thess"],
  ["1TI", 6, "1 Timóteo", "1Tm", "1 Timothy", "1 Tim"],
  ["2TI", 4, "2 Timóteo", "2Tm", "2 Timothy", "2 Tim"],
  ["TIT", 3, "Tito", "Tt", "Titus", "Titus"],
  ["PHM", 1, "Filemom", "Fm", "Philemon", "Phlm"],
  ["HEB", 13, "Hebreus", "Hb", "Hebrews", "Heb"],
  ["JAS", 5, "Tiago", "Tg", "James", "Jas"],
  ["1PE", 5, "1 Pedro", "1Pe", "1 Peter", "1 Pet"],
  ["2PE", 3, "2 Pedro", "2Pe", "2 Peter", "2 Pet"],
  ["1JN", 5, "1 João", "1Jo", "1 John", "1 John"],
  ["2JN", 1, "2 João", "2Jo", "2 John", "2 John"],
  ["3JN", 1, "3 João", "3Jo", "3 John", "3 John"],
  ["JUD", 1, "Judas", "Jd", "Jude", "Jude"],
  ["REV", 22, "Apocalipse", "Ap", "Revelation", "Rev"],
];

function toBooks(rows: Row[], testament: "OT" | "NT", offset: number): Book[] {
  return rows.map(([id, chapters, ptName, ptAbbr, enName, enAbbr], i) => ({
    id,
    order: offset + i + 1,
    testament,
    chapters,
    names: { pt: ptName, en: enName },
    abbr: { pt: ptAbbr, en: enAbbr },
  }));
}

/** The 66 books of the Protestant canon, in order. */
export const BOOKS: readonly Book[] = [
  ...toBooks(OT, "OT", 0),
  ...toBooks(NT, "NT", OT.length),
];

const BY_ID = new Map(BOOKS.map((b) => [b.id, b]));

export function getBook(id: BookId): Book | undefined {
  return BY_ID.get(id);
}

export function bookName(id: BookId, lang: Lang): string {
  return BY_ID.get(id)?.names[lang] ?? id;
}

export function bookAbbr(id: BookId, lang: Lang): string {
  return BY_ID.get(id)?.abbr[lang] ?? id;
}
