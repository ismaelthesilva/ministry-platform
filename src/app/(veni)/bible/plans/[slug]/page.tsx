import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { listBooks } from "@/server/bible/service";
import { getPlan, parsePlanSlug } from "@/server/plans/service";
import { veniLang } from "@/server/veni/lang";
import { parseReadings } from "@/features/plans/readings";
import { bookSlug } from "@/features/bible";
import { PlanView, type PlanDayView } from "@/components/veni/plans/PlanView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reading plan · Veni Bible Study" };

export default async function PlanPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const lang = await veniLang();
  const slug = parsePlanSlug((await params).slug);
  const plan = slug ? await getPlan(slug, lang) : null;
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
    commentary: [r.author, r.book, r.title].filter(Boolean).join(" · "),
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
