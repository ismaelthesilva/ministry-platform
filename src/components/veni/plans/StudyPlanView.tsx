"use client";
import Link from "next/link";
import { Check, ChevronLeft } from "lucide-react";
import type { Lang } from "@/features/bible";
import { mutate, useDeviceState } from "../libraryStore";
import { account, getStrings } from "../strings";

export interface StudyGroupView {
  number: number;
  title: string;
  sessions: { number: number; title: string; passage: string }[];
}

const SLUG = "revelation-study" as const;

/** A sequential plan: sessions in order, grouped by part. No dates, no "today". */
export function StudyPlanView({
  lang,
  title,
  description,
  groups,
  notesLine,
}: {
  lang: Lang;
  title: string;
  description: string;
  groups: StudyGroupView[];
  /** What to say about the study notes; "none" for a Premium member. */
  notesLine: "launch" | "premium" | "none";
}) {
  const t = getStrings(lang);
  const { library, ready } = useDeviceState();
  const done = new Set(
    library.progress.filter((p) => p.plan === SLUG).map((p) => p.day)
  );
  const total = groups.reduce((n, g) => n + g.sessions.length, 0);
  const following = library.plan === SLUG;
  const next = groups
    .flatMap((g) => g.sessions)
    .find((s) => !done.has(s.number));

  return (
    <main id="text" className="veni-page veni-plan">
      <Link href="/bible/plans" className="veni-link-btn veni-plan-back">
        <ChevronLeft size={18} aria-hidden /> {t.allPlans}
      </Link>
      <header className="veni-page-head">
        <div>
          <h1>
            {title}{" "}
            <small className="veni-badge">{account.premiumLabelOnCard}</small>
          </h1>
          <p className="veni-muted">{description}</p>
          {notesLine !== "none" && (
            <p className="veni-muted">
              {notesLine === "launch"
                ? account.notesFreeDuringLaunch
                : account.notesArePremium}
            </p>
          )}
          <p className="veni-muted">{t.sequentialNote}</p>
        </div>
      </header>

      <button
        className="veni-plan-follow"
        aria-pressed={following}
        disabled={!ready}
        onClick={() =>
          mutate({ type: "plan.select", plan: following ? null : SLUG })
        }
      >
        {following ? t.stopPlan : t.usePlan}
      </button>

      {ready && (
        <section className="veni-streak">
          <p>
            <strong>{t.sessionsDone(done.size, total)}</strong>
          </p>
          <progress value={done.size} max={total || 1} />
          {next && done.size > 0 && (
            <Link href={`/bible/plans/${SLUG}/${next.number}`}>
              {t.sessionNumber(next.number)}: {next.title}
            </Link>
          )}
        </section>
      )}

      {groups.map((g) => (
        <section key={g.number} className="veni-study-part">
          <h2>{g.title}</h2>
          <ol className="veni-days">
            {g.sessions.map((s) => (
              <li key={s.number}>
                <div>
                  <small>{t.sessionNumber(s.number)}</small>
                  <Link href={`/bible/plans/${SLUG}/${s.number}`}>
                    {s.title}
                  </Link>
                  <span className="veni-muted">{s.passage}</span>
                </div>
                {done.has(s.number) && (
                  <span className="veni-day-check" aria-hidden>
                    <Check size={20} aria-hidden />
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>
      ))}
    </main>
  );
}
