/**
 * A reader's personal data: what is saved on the device and, when signed in,
 * synced to the account. Pure TypeScript (no React or Prisma) so the web app,
 * the API and the future mobile app share one definition.
 */
import type { BookId, Lang } from "@/features/bible";

export const HIGHLIGHT_COLORS = ["yellow", "green", "blue", "pink"] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export const PLAN_SLUGS = ["bible", "prophetic", "classic"] as const;
export type PlanSlug = (typeof PLAN_SLUGS)[number];

export const MAX_NOTE_LENGTH = 5000;
/** How many chapters "recently read" keeps. */
export const HISTORY_LIMIT = 30;

export interface VerseRange {
  book: BookId;
  chapter: number;
  verseStart: number;
  verseEnd: number;
}

export interface Bookmark extends VerseRange {
  lang: Lang;
}

export interface Highlight {
  book: BookId;
  chapter: number;
  verse: number;
  color: HighlightColor;
}

export interface PersonalNote extends VerseRange {
  text: string;
  /** ISO time of the last edit; the newest edit wins when devices disagree. */
  updatedAt: string;
}

export interface HistoryEntry {
  lang: Lang;
  book: BookId;
  chapter: number;
  at: string;
}

/** One finished day of a plan. Independent of the plan's language. */
export interface PlanProgress {
  plan: PlanSlug;
  day: number;
  at: string;
}

export interface Library {
  bookmarks: Bookmark[];
  highlights: Highlight[];
  notes: PersonalNote[];
  /** Newest first. */
  history: HistoryEntry[];
  progress: PlanProgress[];
  plan: PlanSlug | null;
}

export const emptyLibrary = (): Library => ({
  bookmarks: [],
  highlights: [],
  notes: [],
  history: [],
  progress: [],
  plan: null,
});
