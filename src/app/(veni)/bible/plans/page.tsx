import type { Metadata } from "next";
import { listPlans } from "@/server/plans/service";
import { veniLang } from "@/server/veni/lang";
import { PlanList } from "@/components/veni/plans/PlanList";
import { getStrings } from "@/components/veni/strings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reading plans · Veni Bible Study" };

export default async function PlansPage() {
  const lang = await veniLang();
  const t = getStrings(lang);
  const plans = await listPlans();
  return (
    <main id="text" className="veni-page">
      <header className="veni-page-head">
        <div>
          <h1>{t.plans}</h1>
          <p className="veni-muted">{t.plansIntro}</p>
        </div>
      </header>
      <PlanList plans={plans} lang={lang} />
      <p className="veni-muted veni-plans-more">{t.moreStudyPlans}</p>
    </main>
  );
}
