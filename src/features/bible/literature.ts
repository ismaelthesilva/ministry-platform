import type { BookId, Lang } from "./types";

/** The seven literature types a book can belong to. */
export type LiteratureGroup =
  | "wisdom"
  | "historical"
  | "law"
  | "poetic"
  | "epistles"
  | "prophetic"
  | "apocalyptic";

/** Order the groups are shown in (matches the "7 Types of Biblical Literature" chart). */
export const GROUP_ORDER: readonly LiteratureGroup[] = [
  "wisdom",
  "historical",
  "law",
  "poetic",
  "epistles",
  "prophetic",
  "apocalyptic",
];

export interface GroupInfo {
  id: LiteratureGroup;
  name: Record<Lang, string>;
  /** One line, as on the chart. */
  shortPurpose: Record<Lang, string>;
  /** A sentence or two on how to approach this type. */
  howToRead: Record<Lang, string>;
  exampleBooks: readonly BookId[];
}

export const GROUPS: Record<LiteratureGroup, GroupInfo> = {
  wisdom: {
    id: "wisdom",
    name: { en: "Wisdom", pt: "Sabedoria" },
    shortPurpose: {
      en: "Practical godly living",
      pt: "Vida prática e piedosa",
    },
    howToRead: {
      en: "Read for the principles behind the sayings. Proverbs are general truths, not promises, and Job and Ecclesiastes wrestle honestly with hard questions.",
      pt: "Leia buscando os princípios por trás dos ditados. Provérbios são verdades gerais, não promessas, e Jó e Eclesiastes enfrentam perguntas difíceis com honestidade.",
    },
    exampleBooks: ["JOB", "PRO", "ECC"],
  },
  historical: {
    id: "historical",
    name: { en: "Historical", pt: "Histórico" },
    shortPurpose: {
      en: "God’s work in history",
      pt: "A obra de Deus na história",
    },
    howToRead: {
      en: "Follow the story and ask what it shows about God. Narratives describe what happened; they do not always prescribe what we should do.",
      pt: "Acompanhe a narrativa e pergunte o que ela revela sobre Deus. Os relatos descrevem o que aconteceu; nem sempre prescrevem o que devemos fazer.",
    },
    exampleBooks: ["GEN", "JOS", "MAT", "ACT"],
  },
  law: {
    id: "law",
    name: { en: "Law", pt: "Lei" },
    shortPurpose: {
      en: "God’s commands and holy standards",
      pt: "Os mandamentos e os padrões santos de Deus",
    },
    howToRead: {
      en: "Read each command in the setting of God’s covenant with Israel, then look for the character of God and the principle it teaches.",
      pt: "Leia cada mandamento no contexto da aliança de Deus com Israel e procure o caráter de Deus e o princípio que ele ensina.",
    },
    exampleBooks: ["EXO", "LEV", "DEU"],
  },
  poetic: {
    id: "poetic",
    name: { en: "Poetic", pt: "Poético" },
    shortPurpose: {
      en: "Worship and truth through imagery and emotion",
      pt: "Adoração e verdade por meio de imagens e emoção",
    },
    howToRead: {
      en: "Slow down and let the images work. Poetry speaks in pictures and feeling, so read it as prayer and praise, not as a list of facts.",
      pt: "Vá devagar e deixe as imagens agirem. A poesia fala em figuras e sentimento; leia como oração e louvor, não como lista de fatos.",
    },
    exampleBooks: ["PSA", "SNG", "LAM"],
  },
  epistles: {
    id: "epistles",
    name: { en: "Epistles", pt: "Epístolas" },
    shortPurpose: {
      en: "Doctrine and daily living",
      pt: "Doutrina e vida diária",
    },
    howToRead: {
      en: "These are real letters to real churches. Follow the argument from start to finish, noting what is taught and how it is meant to be lived.",
      pt: "São cartas reais a igrejas reais. Acompanhe o argumento do começo ao fim, observando o que é ensinado e como deve ser vivido.",
    },
    exampleBooks: ["ROM", "HEB", "JAS"],
  },
  prophetic: {
    id: "prophetic",
    name: { en: "Prophetic", pt: "Profético" },
    shortPurpose: {
      en: "Repentance and God’s promises",
      pt: "Arrependimento e promessas de Deus",
    },
    howToRead: {
      en: "Prophets call God’s people back to the covenant and announce both judgment and hope. Learn the historical setting first.",
      pt: "Os profetas chamam o povo de Deus de volta à aliança e anunciam juízo e esperança. Conheça primeiro o contexto histórico.",
    },
    exampleBooks: ["ISA", "JER", "EZK"],
  },
  apocalyptic: {
    id: "apocalyptic",
    name: { en: "Apocalyptic", pt: "Apocalíptico" },
    shortPurpose: {
      en: "God’s future plan through visions and symbols",
      pt: "O plano futuro de Deus por meio de visões e símbolos",
    },
    howToRead: {
      en: "Expect symbols, numbers and vivid scenes. Ask what each image meant to the first readers and what it says about God’s final victory.",
      pt: "Espere símbolos, números e cenas vívidas. Pergunte o que cada imagem significava para os primeiros leitores e o que diz sobre a vitória final de Deus.",
    },
    exampleBooks: ["DAN", "REV"],
  },
};

type Entry = { group: LiteratureGroup; secondary?: LiteratureGroup };

const entries = (group: LiteratureGroup, ids: BookId[]) =>
  ids.map((id) => [id, { group }] as [BookId, Entry]);

/** Book id -> its literature group (and an optional second group). */
const BY_BOOK = new Map<BookId, Entry>([
  ...entries("historical", ["GEN"]),
  ["EXO", { group: "law", secondary: "historical" }],
  ...entries("law", ["LEV", "NUM", "DEU"]),
  ...entries("historical", [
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
  ]),
  ...entries("wisdom", ["JOB"]),
  ...entries("poetic", ["PSA"]),
  ...entries("wisdom", ["PRO", "ECC"]),
  ...entries("poetic", ["SNG"]),
  ...entries("prophetic", ["ISA", "JER"]),
  ...entries("poetic", ["LAM"]),
  ...entries("prophetic", ["EZK"]),
  ...entries("apocalyptic", ["DAN"]),
  ...entries("prophetic", [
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
  ]),
  ...entries("historical", ["MAT", "MRK", "LUK", "JHN", "ACT"]),
  ...entries("epistles", [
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
    "HEB",
    "JAS",
    "1PE",
    "2PE",
    "1JN",
    "2JN",
    "3JN",
    "JUD",
  ]),
  ...entries("apocalyptic", ["REV"]),
]);

export function literatureOf(book: BookId): LiteratureGroup | undefined {
  return BY_BOOK.get(book)?.group;
}

export function secondaryLiteratureOf(
  book: BookId
): LiteratureGroup | undefined {
  return BY_BOOK.get(book)?.secondary;
}
