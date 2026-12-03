import "server-only";
import prisma from "@/lib/prisma";
import {
  HIGHLIGHT_COLORS,
  HISTORY_LIMIT,
  normalizePlanSlug,
  PLAN_LENGTHS,
  type HighlightColor,
  type Library,
  type PlanProgress,
} from "@/features/library/types";
import type { LibraryOp } from "@/features/library/ops";
import type { Lang } from "@/features/bible";

/**
 * Account side of the library. Every query is filtered by `userId`, which the
 * caller must take from the session, never from the request body.
 */

/** A date from a device, never later than now (guards against wrong clocks). */
const clamp = (iso: string) => new Date(Math.min(Date.parse(iso), Date.now()));

export async function getLibrary(userId: string): Promise<Library> {
  const [user, bookmarks, highlights, notes, history, progress] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { selectedPlan: true },
      }),
      prisma.bookmark.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
      }),
      prisma.highlight.findMany({ where: { userId } }),
      prisma.personalNote.findMany({
        where: { userId },
        orderBy: { updatedAt: "asc" },
      }),
      prisma.readingHistory.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: HISTORY_LIMIT,
      }),
      prisma.planProgress.findMany({
        where: { userId },
        select: { plan: true, day: true, completedAt: true },
        orderBy: { completedAt: "asc" },
      }),
    ]);

  const days = new Map<string, PlanProgress>();
  for (const p of progress) {
    const plan = normalizePlanSlug(p.plan);
    if (!plan) continue;
    days.set(`${plan}:${p.day}`, {
      plan,
      day: p.day,
      at: p.completedAt.toISOString(),
    });
  }

  return {
    // The table has no language: Veni links use the reader's current release.
    bookmarks: bookmarks.map((b) => ({
      lang: "en" as const,
      book: b.book,
      chapter: b.chapter,
      verseStart: b.verseStart,
      verseEnd: b.verseEnd,
    })),
    highlights: highlights
      .filter((h) => (HIGHLIGHT_COLORS as readonly string[]).includes(h.color))
      .map((h) => ({
        book: h.book,
        chapter: h.chapter,
        verse: h.verse,
        color: h.color as HighlightColor,
      })),
    notes: notes.map((n) => ({
      book: n.book,
      chapter: n.chapter,
      verseStart: n.verseStart,
      verseEnd: n.verseEnd,
      text: n.text,
      updatedAt: n.updatedAt.toISOString(),
    })),
    history: history.map((h) => ({
      lang: h.language as Lang,
      book: h.book,
      chapter: h.chapter,
      at: h.updatedAt.toISOString(),
    })),
    progress: [...days.values()],
    plan: normalizePlanSlug(user?.selectedPlan),
  };
}

async function applyOne(userId: string, op: LibraryOp) {
  switch (op.type) {
    case "bookmark.add": {
      const { book, chapter, verseStart, verseEnd } = op.bookmark;
      const data = { userId, book, chapter, verseStart, verseEnd };
      await prisma.bookmark.createMany({ data, skipDuplicates: true });
      return;
    }
    case "bookmark.remove":
      await prisma.bookmark.deleteMany({ where: { userId, ...op.range } });
      return;
    case "highlight.set": {
      const { book, chapter, verse, color } = op;
      if (!color) {
        await prisma.highlight.deleteMany({
          where: { userId, book, chapter, verse },
        });
        return;
      }
      await prisma.highlight.upsert({
        where: {
          userId_book_chapter_verse: { userId, book, chapter, verse },
        },
        update: { color },
        create: { userId, book, chapter, verse, color },
      });
      return;
    }
    case "note.set": {
      const { text, updatedAt, ...range } = op.note;
      const at = clamp(updatedAt);
      const where = { userId, ...range };
      // Create if missing, then overwrite only an older edit.
      await prisma.personalNote.createMany({
        data: { ...where, text, updatedAt: at },
        skipDuplicates: true,
      });
      await prisma.personalNote.updateMany({
        where: { ...where, updatedAt: { lt: at } },
        data: { text, updatedAt: at },
      });
      return;
    }
    case "note.remove":
      await prisma.personalNote.deleteMany({
        where: { userId, ...op.range },
      });
      return;
    case "history.visit": {
      const { lang: language, book, chapter, at: iso } = op.entry;
      const at = clamp(iso);
      const where = { userId, language, book, chapter };
      await prisma.readingHistory.createMany({
        data: { ...where, updatedAt: at },
        skipDuplicates: true,
      });
      await prisma.readingHistory.updateMany({
        where: { ...where, updatedAt: { lt: at } },
        data: { updatedAt: at },
      });
      return;
    }
    case "progress.add": {
      const { plan, day, at } = op.progress;
      if (day > PLAN_LENGTHS[plan]) return;
      await prisma.planProgress.createMany({
        data: { userId, plan, day, completedAt: clamp(at) },
        skipDuplicates: true,
      });
      return;
    }
    case "progress.remove":
      await prisma.planProgress.deleteMany({
        where: { userId, plan: op.plan, day: op.day },
      });
      return;
    case "plan.select": {
      if (op.onlyIfNone) {
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: { selectedPlan: true },
        });
        if (user?.selectedPlan) return;
      }
      await prisma.user.update({
        where: { id: userId },
        data: { selectedPlan: op.plan },
      });
      return;
    }
  }
}

/** Applies operations in order. Each one is idempotent, so retries are safe. */
export async function applyLibraryOps(userId: string, ops: LibraryOp[]) {
  for (const op of ops) await applyOne(userId, op);
}
