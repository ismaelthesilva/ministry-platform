import { z } from "zod";
import { getBook } from "@/features/bible";
import { HIGHLIGHT_COLORS, MAX_NOTE_LENGTH, PLAN_SLUGS } from "./types";
import type { LibraryOp } from "./ops";

/** Small enough for one serverless request, even on a first full upload. */
export const MAX_OPS_PER_REQUEST = 100;

const lang = z.enum(["pt", "en"]);
const book = z.string().refine((id) => !!getBook(id), "Unknown book");
const chapter = z.number().int().min(1).max(150);
const verse = z.number().int().min(1).max(176);
const time = z.iso.datetime();
const day = z.number().int().min(1).max(366);
const planSlug = z.enum(PLAN_SLUGS);
const color = z.enum(HIGHLIGHT_COLORS);

const rangeShape = { book, chapter, verseStart: verse, verseEnd: verse };
const ordered = (r: { verseStart: number; verseEnd: number }) =>
  r.verseEnd >= r.verseStart;
const range = z.object(rangeShape).refine(ordered, "Invalid verse range");

const bookmark = z.object({ ...rangeShape, lang }).refine(ordered);
const note = z
  .object({
    ...rangeShape,
    text: z.string().trim().min(1).max(MAX_NOTE_LENGTH),
    updatedAt: time,
  })
  .refine(ordered);
const historyEntry = z.object({ lang, book, chapter, at: time });
const progress = z.object({ plan: planSlug, day, at: time });

const ops = z.discriminatedUnion("type", [
  z.object({ type: z.literal("bookmark.add"), bookmark }),
  z.object({ type: z.literal("bookmark.remove"), range }),
  z.object({
    type: z.literal("highlight.set"),
    book,
    chapter,
    verse,
    color: color.nullable(),
  }),
  z.object({ type: z.literal("note.set"), note }),
  z.object({ type: z.literal("note.remove"), range }),
  z.object({ type: z.literal("history.visit"), entry: historyEntry }),
  z.object({ type: z.literal("progress.add"), progress }),
  z.object({ type: z.literal("progress.remove"), plan: planSlug, day }),
  z.object({
    type: z.literal("plan.select"),
    plan: planSlug.nullable(),
    onlyIfNone: z.boolean().optional(),
  }),
]);

// With `strict: false` Zod infers nullable fields as optional; the runtime
// check still requires them, so the cast is safe.
export const opSchema = ops as unknown as z.ZodType<LibraryOp>;

export const syncRequestSchema = z.object({
  ops: z.array(opSchema).max(MAX_OPS_PER_REQUEST),
});

export const librarySchema = z.object({
  bookmarks: z.array(bookmark),
  highlights: z.array(z.object({ book, chapter, verse, color })),
  notes: z.array(note),
  history: z.array(historyEntry),
  progress: z.array(progress),
  plan: planSlug.nullable(),
});
