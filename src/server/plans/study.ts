import "server-only";
import raw from "../../../content/plans/revelation-bible-study.en.json";
import {
  sessionOf,
  studyPlanSchema,
  type StudyPlan,
  type StudySession,
} from "@/features/plans/study-plan";

let cached: StudyPlan | null = null;

/** The Revelation Bible Study, validated once and kept in memory. */
export function getStudyPlan(): StudyPlan {
  return (cached ??= studyPlanSchema.parse(raw));
}

export function getStudySession(n: number): StudySession | null {
  return sessionOf(getStudyPlan(), n);
}
