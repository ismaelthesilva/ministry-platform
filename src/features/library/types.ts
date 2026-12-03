/**
 * A reader's personal data: what is saved on the device and, when signed in,
 * synced to the account. Pure TypeScript (no React or Prisma) so the web app,
 * the API and the future mobile app share one definition.
 */
import type { BookId, Lang } from "@/features/bible";

export const HIGHLIGHT_COLORS = ["yellow", "green", "blue", "pink"] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export const PLAN_SLUGS = ["bible-in-a-year", "revelation-study"] as const;
export type PlanSlug = (typeof PLAN_SLUGS)[number];

/** Calendar plans follow the date (day 1-365); sequential plans are at the reader's pace. */
export const PLAN_KINDS: Record<PlanSlug, "calendar" | "sequential"> = {
  "bible-in-a-year": "calendar",
  "revelation-study": "sequential",
};

/** How many days or sessions each plan has. */
export const PLAN_LENGTHS: Record<PlanSlug, number> = {
  "bible-in-a-year": 365,
  "revelation-study": 42,
};

/** Slugs stored by earlier versions. "prophetic" and "classic" no longer exist. */
const LEGACY_PLAN_SLUGS: Record<string, PlanSlug | null> = {
  bible: "bible-in-a-year",
  prophetic: null,
  classic: null,
};

/** A stored slug as a current one; null when the plan is gone or unknown. */
export function normalizePlanSlug(value: unknown): PlanSlug | null {
  if (typeof value !== "string") return null;
  if ((PLAN_SLUGS as readonly string[]).includes(value)) {
    return value as PlanSlug;
  }
  return LEGACY_PLAN_SLUGS[value] ?? null;
}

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
