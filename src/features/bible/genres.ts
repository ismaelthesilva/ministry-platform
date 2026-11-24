import type { BookId, Lang } from "./types";

export type GenreId =
  | "law"
  | "history"
  | "wisdom"
  | "major-prophets"
  | "minor-prophets"
  | "gospels"
  | "acts"
  | "paul"
  | "general-letters"
  | "apocalypse";

export interface Genre {
  id: GenreId;
  testament: "OT" | "NT";
  name: Record<Lang, string>;
  blurb: Record<Lang, string>;
  books: readonly BookId[];
}

/** Literary types of the 66-book canon, in canon order. Pure data. */
export const GENRES: readonly Genre[] = [
  {
    id: "law",
    testament: "OT",
    name: { en: "Law", pt: "Lei" },
    blurb: {
      en: "Creation, covenant and the law given through Moses.",
      pt: "Criação, aliança e a lei dada por meio de Moisés.",
    },
    books: ["GEN", "EXO", "LEV", "NUM", "DEU"],
  },
  {
    id: "history",
    testament: "OT",
    name: { en: "History", pt: "História" },
    blurb: {
      en: "Israel in the land, from Joshua to the return from exile.",
      pt: "Israel na terra, de Josué ao retorno do exílio.",
    },
    books: [
      "JOS",
      "JDG",
      "RUT",
      "1SA",
      "2SA",
      "1KI",
      "2KI",
      "1CH",
      "2CH",
      "EZR",
      "NEH",
      "EST",
    ],
  },
  {
    id: "wisdom",
    testament: "OT",
    name: { en: "Wisdom & Poetry", pt: "Sabedoria e Poesia" },
    blurb: {
      en: "Prayer, praise, lament and wisdom for daily life.",
      pt: "Oração, louvor, lamento e sabedoria para o dia a dia.",
    },
    books: ["JOB", "PSA", "PRO", "ECC", "SNG"],
  },
  {
    id: "major-prophets",
    testament: "OT",
    name: { en: "Major Prophets", pt: "Profetas Maiores" },
    blurb: {
      en: "Long prophetic books of judgment and hope.",
      pt: "Livros proféticos longos de juízo e esperança.",
    },
    books: ["ISA", "JER", "LAM", "EZK", "DAN"],
  },
  {
    id: "minor-prophets",
    testament: "OT",
    name: { en: "Minor Prophets", pt: "Profetas Menores" },
    blurb: {
      en: "Twelve shorter voices calling God’s people back.",
      pt: "Doze vozes mais curtas chamando o povo de Deus de volta.",
    },
    books: [
      "HOS",
      "JOL",
      "AMO",
      "OBA",
      "JON",
      "MIC",
      "NAM",
      "HAB",
      "ZEP",
      "HAG",
      "ZEC",
      "MAL",
    ],
  },
  {
    id: "gospels",
    testament: "NT",
    name: { en: "Gospels", pt: "Evangelhos" },
    blurb: {
      en: "The life, death and resurrection of Jesus.",
      pt: "A vida, a morte e a ressurreição de Jesus.",
    },
    books: ["MAT", "MRK", "LUK", "JHN"],
  },
  {
    id: "acts",
    testament: "NT",
    name: { en: "Acts", pt: "Atos" },
    blurb: {
      en: "The Spirit and the early church spreading the good news.",
      pt: "O Espírito e a igreja primitiva espalhando as boas novas.",
    },
    books: ["ACT"],
  },
  {
    id: "paul",
    testament: "NT",
    name: { en: "Paul’s Letters", pt: "Cartas de Paulo" },
    blurb: {
      en: "Letters to churches and co-workers.",
      pt: "Cartas a igrejas e a colaboradores.",
    },
    books: [
      "ROM",
      "1CO",
      "2CO",
      "GAL",
      "EPH",
      "PHP",
      "COL",
      "1TH",
      "2TH",
      "1TI",
      "2TI",
      "TIT",
      "PHM",
    ],
  },
  {
    id: "general-letters",
    testament: "NT",
    name: { en: "General Letters", pt: "Cartas Gerais" },
    blurb: {
      en: "Letters to the wider church on faith and endurance.",
      pt: "Cartas à igreja em geral sobre fé e perseverança.",
    },
    books: ["HEB", "JAS", "1PE", "2PE", "1JN", "2JN", "3JN", "JUD"],
  },
  {
    id: "apocalypse",
    testament: "NT",
    name: { en: "Revelation", pt: "Apocalipse" },
    blurb: {
      en: "Prophecy and vision of Christ’s victory.",
      pt: "Profecia e visão da vitória de Cristo.",
    },
    books: ["REV"],
  },
];

const BY_BOOK = new Map<BookId, Genre>(
  GENRES.flatMap((g) => g.books.map((b) => [b, g] as const))
);

export function genreOf(book: BookId): Genre | undefined {
  return BY_BOOK.get(book);
}
