/**
 * Every change to a library is an operation. The device applies it at once and,
 * when signed in, queues it for the server. All operations are idempotent, so
 * re-sending a batch after a lost connection is safe.
 */
import {
  HISTORY_LIMIT,
  type Bookmark,
  type HighlightColor,
  type HistoryEntry,
  type Library,
  type PersonalNote,
  type PlanProgress,
  type PlanSlug,
  type VerseRange,
} from "./types";

export type LibraryOp =
  | { type: "bookmark.add"; bookmark: Bookmark }
  | { type: "bookmark.remove"; range: VerseRange }
  | {
      type: "highlight.set";
      book: string;
      chapter: number;
      verse: number;
      /** null removes the highlight. */
      color: HighlightColor | null;
    }
  | { type: "note.set"; note: PersonalNote }
  | { type: "note.remove"; range: VerseRange }
  | { type: "history.visit"; entry: HistoryEntry }
  | { type: "progress.add"; progress: PlanProgress }
  | { type: "progress.remove"; plan: PlanSlug; day: number }
  | {
      type: "plan.select";
      plan: PlanSlug | null;
      /** Used when uploading guest data: never replace the account's plan. */
      onlyIfNone?: boolean;
    };

export const sameRange = (a: VerseRange, b: VerseRange) =>
  a.book === b.book &&
  a.chapter === b.chapter &&
  a.verseStart === b.verseStart &&
  a.verseEnd === b.verseEnd;

export function applyOp(lib: Library, op: LibraryOp): Library {
  switch (op.type) {
    case "bookmark.add":
      return lib.bookmarks.some((b) => sameRange(b, op.bookmark))
        ? lib
        : { ...lib, bookmarks: [...lib.bookmarks, op.bookmark] };
    case "bookmark.remove":
      return {
        ...lib,
        bookmarks: lib.bookmarks.filter((b) => !sameRange(b, op.range)),
      };
    case "highlight.set": {
      const rest = lib.highlights.filter(
        (h) =>
          !(
            h.book === op.book &&
            h.chapter === op.chapter &&
            h.verse === op.verse
          )
      );
      const { book, chapter, verse, color } = op;
      return {
        ...lib,
        highlights: color ? [...rest, { book, chapter, verse, color }] : rest,
      };
    }
    case "note.set": {
      const old = lib.notes.find((n) => sameRange(n, op.note));
      if (old && old.updatedAt > op.note.updatedAt) return lib;
      return {
        ...lib,
        notes: [...lib.notes.filter((n) => !sameRange(n, op.note)), op.note],
      };
    }
    case "note.remove":
      return {
        ...lib,
        notes: lib.notes.filter((n) => !sameRange(n, op.range)),
      };
    case "history.visit": {
      const same = (h: HistoryEntry) =>
        h.lang === op.entry.lang &&
        h.book === op.entry.book &&
        h.chapter === op.entry.chapter;
      const old = lib.history.find(same);
      if (old && old.at >= op.entry.at) return lib;
      return {
        ...lib,
        history: [op.entry, ...lib.history.filter((h) => !same(h))]
          .sort((a, b) => b.at.localeCompare(a.at))
          .slice(0, HISTORY_LIMIT),
      };
    }
    case "progress.add":
      return lib.progress.some(
        (p) => p.plan === op.progress.plan && p.day === op.progress.day
      )
        ? lib
        : { ...lib, progress: [...lib.progress, op.progress] };
    case "progress.remove":
      return {
        ...lib,
        progress: lib.progress.filter(
          (p) => !(p.plan === op.plan && p.day === op.day)
        ),
      };
    case "plan.select":
      return op.onlyIfNone && lib.plan ? lib : { ...lib, plan: op.plan };
  }
}

export const applyOps = (lib: Library, ops: LibraryOp[]) =>
  ops.reduce(applyOp, lib);

/** Everything a guest saved, as operations to merge into their account. */
export function uploadOps(lib: Library): LibraryOp[] {
  return [
    ...lib.bookmarks.map((bookmark) => ({
      type: "bookmark.add" as const,
      bookmark,
    })),
    ...lib.highlights.map((h) => ({ type: "highlight.set" as const, ...h })),
    ...lib.notes.map((note) => ({ type: "note.set" as const, note })),
    ...lib.history.map((entry) => ({ type: "history.visit" as const, entry })),
    ...lib.progress.map((progress) => ({
      type: "progress.add" as const,
      progress,
    })),
    ...(lib.plan
      ? [{ type: "plan.select" as const, plan: lib.plan, onlyIfNone: true }]
      : []),
  ];
}

/**
 * What to do with the device's data when the session is known.
 * - guest: nothing to sync.
 * - upload: first sign-in on this device; merge the guest data into the account.
 * - resume: same account as before; send whatever is still queued.
 * - replace: someone else signed in; their predecessor's data must not leak.
 */
export type SyncPlan = "guest" | "upload" | "resume" | "replace";

export function syncPlan(
  owner: string | null,
  userId: string | null
): SyncPlan {
  if (!userId) return "guest";
  if (!owner) return "upload";
  return owner === userId ? "resume" : "replace";
}
