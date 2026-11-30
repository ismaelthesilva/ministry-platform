import "server-only";
import prisma from "@/lib/prisma";
import {
  HIGHLIGHT_COLORS,
  HISTORY_LIMIT,
  PLAN_SLUGS,
  type HighlightColor,
  type Library,
  type PlanProgress,
  type PlanSlug,
} from "@/features/library/types";
import type { LibraryOp } from "@/features/library/ops";
import type { Lang } from "@/features/bible";

/**
 * Account side of the library. Every query is filtered by `userId`, which the
 * caller must take from the session, never from the request body.
 */

const isSlug = (s: string): s is PlanSlug =>
  (PLAN_SLUGS as readonly string[]).includes(s);

/** A date from a device, never later than now (guards against wrong clocks). */
const clamp = (iso: string) => new Date(Math.min(Date.parse(iso), Date.now()));

export async function getLibrary(userId: string): Promise<Library> {
  const [user, bookmarks, highlights, notes, history, progress] =
    await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { selectedPlanId: true },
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
      prisma.userProgress.findMany({
        where: { userId },
        select: {
          completedAt: true,
          reading: {
            select: { dayNumber: true, plan: { select: { slug: true } } },
          },
        },
        orderBy: { completedAt: "asc" },
      }),
    ]);

  const selected = user?.selectedPlanId
    ? await prisma.plan.findUnique({
        where: { id: user.selectedPlanId },
        select: { slug: true },
      })
    : null;

  // The tracker stores progress per language; one entry per plan day here.
  const days = new Map<string, PlanProgress>();
  for (const p of progress) {
    const { slug } = p.reading.plan;
    if (!isSlug(slug)) continue;
    const key = `${slug}:${p.reading.dayNumber}`;
    if (!days.has(key))
      days.set(key, {
        plan: slug,
        day: p.reading.dayNumber,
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
    plan: selected && isSlug(selected.slug) ? selected.slug : null,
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
      const readings = await prisma.dailyReading.findMany({
        where: { dayNumber: day, plan: { slug: plan } },
        select: { id: true, plan: { select: { language: true } } },
      });
      if (readings.length === 0) return;
      const done = await prisma.userProgress.count({
        where: { userId, readingId: { in: readings.map((r) => r.id) } },
      });
      if (done > 0) return;
      // Write to the language the reader already uses, so the tracker agrees.
      const language = await planLanguage(userId);
      const reading =
        readings.find((r) => r.plan.language === language) ?? readings[0];
      await prisma.userProgress.createMany({
        data: { userId, readingId: reading.id, completedAt: clamp(at) },
        skipDuplicates: true,
      });
      return;
    }
    case "progress.remove":
      // Both languages, or the day would come back on the next read.
      await prisma.userProgress.deleteMany({
        where: {
          userId,
          reading: { dayNumber: op.day, plan: { slug: op.plan } },
        },
      });
      return;
    case "plan.select": {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { selectedPlanId: true },
      });
      if (op.onlyIfNone && user?.selectedPlanId) return;
      let selectedPlanId: string | null = null;
      if (op.plan) {
        const language = await planLanguage(userId);
        const plans = await prisma.plan.findMany({ where: { slug: op.plan } });
        const plan = plans.find((p) => p.language === language) ?? plans[0];
        if (!plan) return;
        selectedPlanId = plan.id;
      }
      await prisma.user.update({
        where: { id: userId },
        data: { selectedPlanId },
      });
      return;
    }
  }
}

/** Language of the reader's current tracker plan; English for new readers. */
async function planLanguage(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { selectedPlanId: true },
  });
  if (!user?.selectedPlanId) return "en";
  const plan = await prisma.plan.findUnique({
    where: { id: user.selectedPlanId },
    select: { language: true },
  });
  return plan?.language ?? "en";
}

/** Applies operations in order. Each one is idempotent, so retries are safe. */
export async function applyLibraryOps(userId: string, ops: LibraryOp[]) {
  for (const op of ops) await applyOne(userId, op);
}
