/**
 * The sequential study plan (Revelation Bible Study). Its commentary lives in
 * one JSON file, `content/plans/revelation-bible-study.en.json`, validated by
 * this schema. Pure TypeScript so the server, tests and mobile app share it.
 */
import { z } from "zod";

export const studyBlockSchema = z.object({
  type: z.enum(["heading", "paragraph", "scripture", "prayer"]),
  text: z.string().min(1),
});
export type StudyBlock = z.infer<typeof studyBlockSchema>;

export const studyRangeSchema = z
  .object({
    chapter: z.number().int().min(1).max(22),
    from: z.number().int().min(1),
    to: z.number().int().min(1),
  })
  .refine((r) => r.to >= r.from, { message: "range ends before it starts" });
export type StudyRange = z.infer<typeof studyRangeSchema>;

export const studySessionSchema = z.object({
  number: z.number().int().min(1),
  part: z.number().int().min(1),
  title: z.string().min(1),
  subtitle: z.string(),
  passage: z.object({
    label: z.string().min(1),
    ranges: z.array(studyRangeSchema).min(1),
  }),
  estimatedMinutes: z.number().int().min(1),
  blocks: z.array(studyBlockSchema).min(1),
  notes: z.array(z.object({ number: z.number().int(), text: z.string() })),
});
export type StudySession = z.infer<typeof studySessionSchema>;

export const studyPlanSchema = z.object({
  schemaVersion: z.literal(1),
  slug: z.literal("revelation-study"),
  language: z.literal("en"),
  title: z.string().min(1),
  description: z.string().min(1),
  status: z.enum(["provisional", "final"]),
  source: z.object({
    title: z.string(),
    series: z.string(),
    volume: z.number().int(),
    author: z.string(),
  }),
  introduction: z.object({
    title: z.string(),
    subtitle: z.string(),
    blocks: z.array(studyBlockSchema),
  }),
  parts: z.array(
    z.object({
      number: z.number().int().min(1),
      title: z.string().min(1),
      tagline: z.string().optional(),
    })
  ),
  sessions: z.array(studySessionSchema),
});
export type StudyPlan = z.infer<typeof studyPlanSchema>;

export const STUDY_SESSION_COUNT = 42;

/** "7" → 7. Anything that is not a whole number from 1 to 42 → null. */
export function parseSessionNumber(value: string): number | null {
  if (!/^\d{1,3}$/.test(value)) return null;
  const n = Number(value);
  return n >= 1 && n <= STUDY_SESSION_COUNT ? n : null;
}

export function sessionOf(plan: StudyPlan, n: number): StudySession | null {
  return plan.sessions.find((s) => s.number === n) ?? null;
}

/** The part a session belongs to, with the sessions in it, in reading order. */
export function sessionsByPart(plan: StudyPlan) {
  return plan.parts.map((part) => ({
    part,
    sessions: plan.sessions.filter((s) => s.part === part.number),
  }));
}

/**
 * What anyone may see: titles, passages and parts. No commentary text. This is
 * the only shape of the plan that leaves the server for a locked member.
 */
export type StudyOutlineSession = Omit<StudySession, "blocks" | "notes">;
export type StudyOutline = Omit<StudyPlan, "introduction" | "sessions"> & {
  sessions: StudyOutlineSession[];
};

export function outlineOf(plan: StudyPlan): StudyOutline {
  // Name the fields that stay, so a new commentary field can never leak by default.
  const { introduction: _i, sessions, ...rest } = plan;
  void _i;
  return {
    ...rest,
    sessions: sessions.map((s) => ({
      number: s.number,
      part: s.part,
      title: s.title,
      subtitle: s.subtitle,
      passage: s.passage,
      estimatedMinutes: s.estimatedMinutes,
    })),
  };
}

/** The first paragraph of a session: the teaser a locked member sees. */
export function teaserOf(session: Pick<StudySession, "blocks">): string | null {
  return session.blocks.find((b) => b.type === "paragraph")?.text ?? null;
}

export function outlineSessionsByPart(plan: StudyOutline) {
  return plan.parts.map((part) => ({
    part,
    sessions: plan.sessions.filter((s) => s.part === part.number),
  }));
}
