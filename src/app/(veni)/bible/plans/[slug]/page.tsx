import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listBooks } from "@/server/bible/service";
import { getPlan, parsePlanSlug } from "@/server/plans/service";
import { veniLang } from "@/server/veni/lang";
import { parseReadings } from "@/features/plans/readings";
import { bookSlug } from "@/features/bible";
import { PlanView, type PlanDayView } from "@/components/veni/plans/PlanView";
import { StudyPlanView } from "@/components/veni/plans/StudyPlanView";
import { getStudyPlanOutline } from "@/server/plans/study";
import { outlineSessionsByPart } from "@/features/plans/study-plan";
import { commentaryAccess } from "@/server/access";
import { launchAccessActive } from "@/features/access";
import { sessionUserId } from "@/server/user/http";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reading plan · Veni Bible Study" };

export default async function PlanPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const lang = await veniLang();
  const slug = parsePlanSlug((await params).slug);
  if (!slug) notFound();

  if (slug === "revelation-study") {
    const study = getStudyPlanOutline();
    const access = await commentaryAccess(await sessionUserId());
    return (
      <StudyPlanView
        lang={lang}
        title={study.title}
        description={study.description}
        notesLine={
          access === "unlocked-premium"
            ? "none"
            : launchAccessActive(new Date(), process.env.PREMIUM_FREE_UNTIL)
            ? "launch"
            : "premium"
        }
        groups={outlineSessionsByPart(study).map(({ part, sessions }) => ({
          number: part.number,
          title: part.title,
          sessions: sessions.map((x) => ({
            number: x.number,
            title: x.title,
            passage: x.passage.label,
          })),
        }))}
      />
    );
  }

  const plan = await getPlan(slug);
  if (!plan) notFound();

  const published = new Map(
    (await listBooks(lang)).books.map((b) => [b.id, new Set(b.chapters)])
  );
  // Link only passages that are published.
  const days: PlanDayView[] = plan.readings.map((r) => ({
    day: r.day,
    parts: parseReadings(r.bible ?? "").map(({ label, ref }) => ({
      label,
      href:
        ref && published.get(ref.book)?.has(ref.chapter)
          ? `/bible/${lang}/${bookSlug(ref.book, lang)}/${ref.chapter}`
          : null,
    })),
  }));

  return (
    <PlanView
      lang={lang}
      slug={plan.slug}
      title={plan.title}
      description={plan.description}
      days={days}
    />
  );
}
