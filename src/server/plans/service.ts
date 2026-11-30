import "server-only";
import prisma from "@/lib/prisma";
import { PLAN_SLUGS, type PlanSlug } from "@/features/library/types";
import type { Lang } from "@/features/bible";
import type { PlanDetail, PlanSummary } from "./schemas";

/** The tracker's tables say "br" for Portuguese. */
const dbLanguage = (lang: Lang) => (lang === "pt" ? "br" : "en");

export const parsePlanSlug = (value: string): PlanSlug | null =>
  (PLAN_SLUGS as readonly string[]).includes(value)
    ? (value as PlanSlug)
    : null;

export async function listPlans(lang: Lang): Promise<PlanSummary[]> {
  const rows = await prisma.plan.findMany({
    where: { language: dbLanguage(lang) },
    select: { slug: true, title: true, description: true },
  });
  return PLAN_SLUGS.flatMap((slug) => {
    const row = rows.find((r) => r.slug === slug);
    return row
      ? [{ slug, title: row.title, description: row.description }]
      : [];
  });
}

export async function getPlan(
  slug: PlanSlug,
  lang: Lang
): Promise<PlanDetail | null> {
  const plan = await prisma.plan.findFirst({
    where: { slug, language: dbLanguage(lang) },
    include: { readings: { orderBy: { dayNumber: "asc" } } },
  });
  if (!plan) return null;
  return {
    slug,
    title: plan.title,
    description: plan.description,
    readings: plan.readings.map((r) => ({
      day: r.dayNumber,
      date: r.date,
      bible: r.bible,
      author: r.author,
      book: r.book,
      title: r.title,
    })),
  };
}
