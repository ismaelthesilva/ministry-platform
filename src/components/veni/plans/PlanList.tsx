"use client";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Lang } from "@/features/bible";
import type { PlanSummary } from "@/server/plans/schemas";
import { useDeviceState } from "../libraryStore";
import { account, getStrings } from "../strings";

export function PlanList({
  plans,
  lang,
}: {
  plans: PlanSummary[];
  lang: Lang;
}) {
  const t = getStrings(lang);
  const { library } = useDeviceState();
  if (plans.length === 0) return <p className="veni-muted">{t.noPlans}</p>;
  return (
    <ul className="veni-plan-list">
      {plans.map((p) => {
        const done = library.progress.filter((x) => x.plan === p.slug).length;
        const current = library.plan === p.slug;
        return (
          <li key={p.slug}>
            <Link
              href={`/bible/plans/${p.slug}`}
              data-current={current || undefined}
            >
              <span>
                {current && <small>{t.yourPlan}</small>}
                <strong>
                  {p.title}
                  {p.slug === "revelation-study" && (
                    <small className="veni-badge">
                      {account.premiumLabelOnCard}
                    </small>
                  )}
                </strong>
                {p.description && <span>{p.description}</span>}
                {done > 0 && (
                  <small>
                    {p.kind === "sequential"
                      ? t.sessionsDone(done, p.length)
                      : t.daysDone(done, p.length)}
                  </small>
                )}
              </span>
              <ArrowRight size={22} aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
