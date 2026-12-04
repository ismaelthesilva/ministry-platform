import "server-only";
import prisma from "@/lib/prisma";
import {
  PLAN_KINDS,
  PLAN_LENGTHS,
  PLAN_SLUGS,
  normalizePlanSlug,
  type PlanSlug,
} from "@/features/library/types";
import { getStudyPlanOutline } from "./study";
import type { PlanDetail, PlanSummary } from "./schemas";

/** Release 1 is English only: plan rows are stored with language "en". */
const PLAN_LANGUAGE = "en";

/** Current slugs only. Old ones ("bible", "prophetic", "classic") are not plans. */
export const parsePlanSlug = (value: string): PlanSlug | null =>
  (PLAN_SLUGS as readonly string[]).includes(value)
    ? normalizePlanSlug(value)
    : null;

const summary = (
  slug: PlanSlug,
  title: string,
  description: string | null
): PlanSummary => ({
  slug,
  title,
  description,
  kind: PLAN_KINDS[slug],
  length: PLAN_LENGTHS[slug],
});

export async function listPlans(): Promise<PlanSummary[]> {
  const year = await prisma.plan.findFirst({
    where: { slug: "bible-in-a-year", language: PLAN_LANGUAGE },
    select: { title: true, description: true },
  });
  const study = getStudyPlanOutline();
  return [
    ...(year ? [summary("bible-in-a-year", year.title, year.description)] : []),
    summary("revelation-study", study.title, study.description),
  ];
}

/** The calendar plan, with a reading for each day. */
export async function getPlan(
  slug: PlanSlug
): Promise<(PlanDetail & { slug: "bible-in-a-year" }) | null> {
  if (slug !== "bible-in-a-year") return null;
  const plan = await prisma.plan.findFirst({
    where: { slug, language: PLAN_LANGUAGE },
    include: { readings: { orderBy: { dayNumber: "asc" } } },
  });
  if (!plan) return null;
  return {
    slug: "bible-in-a-year",
    title: plan.title,
    description: plan.description,
    kind: PLAN_KINDS[slug],
    length: PLAN_LENGTHS[slug],
    readings: plan.readings.map((r) => ({
      day: r.dayNumber,
      date: r.date,
      bible: r.bible,
    })),
  };
}
