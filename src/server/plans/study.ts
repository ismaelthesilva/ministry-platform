import "server-only";
import raw from "../../../content/plans/revelation-bible-study.en.json";
import {
  outlineOf,
  sessionOf,
  studyPlanSchema,
  teaserOf,
  type StudyBlock,
  type StudyOutline,
  type StudyOutlineSession,
  type StudyPlan,
} from "@/features/plans/study-plan";
import type { AccessState } from "@/features/access";

let cached: StudyPlan | null = null;

/** The full plan, commentary included. Private to this module on purpose. */
function fullPlan(): StudyPlan {
  return (cached ??= studyPlanSchema.parse(raw));
}

/** Titles, subtitles, passages and parts. Always allowed. */
export function getStudyPlanOutline(): StudyOutline {
  return outlineOf(fullPlan());
}

export type StudySessionContent = {
  /** Header of the session: always present. */
  session: StudyOutlineSession;
  access: AccessState;
} & (
  | {
      access: "unlocked-launch" | "unlocked-premium";
      blocks: StudyBlock[];
      notes: { number: number; text: string }[];
    }
  | { access: "locked"; teaser: string | null }
);

/**
 * One session. The commentary (blocks and notes) is returned only when
 * `access` is unlocked; a locked member gets the header and the first
 * paragraph as a teaser, nothing more.
 */
export function getStudySessionContent(
  n: number,
  access: AccessState
): StudySessionContent | null {
  const full = sessionOf(fullPlan(), n);
  if (!full) return null;
  const session = outlineOf({ ...fullPlan(), sessions: [full] }).sessions[0];
  if (access === "locked") {
    return { session, access, teaser: teaserOf(full) };
  }
  return { session, access, blocks: full.blocks, notes: full.notes };
}
