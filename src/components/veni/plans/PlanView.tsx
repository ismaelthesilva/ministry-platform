"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft } from "lucide-react";
import type { Lang } from "@/features/bible";
import type { PlanSlug } from "@/features/library/types";
import {
  lastSevenDays,
  planDay,
  planMonth,
  streak,
} from "@/features/plans/calendar";
import { mutate, useDeviceState } from "../libraryStore";
import { getStrings } from "../strings";

export interface PlanDayView {
  day: number;
  parts: { label: string; href: string | null }[];
  commentary: string;
}

const locale = (lang: Lang) => (lang === "pt" ? "pt-BR" : "en");

/** A plan day as a calendar date ("5 Mar"), taken from a non-leap year. */
const dateLabel = (day: number, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), {
    day: "numeric",
    month: "short",
  }).format(new Date(2026, 0, day, 12));

export function PlanView({
  lang,
  slug,
  title,
  description,
  days,
}: {
  lang: Lang;
  slug: PlanSlug;
  title: string;
  description: string | null;
  days: PlanDayView[];
}) {
  const t = getStrings(lang);
  const { library, ready } = useDeviceState();
  const [picked, setPicked] = useState<number | null>(null);

  const progress = library.progress.filter((p) => p.plan === slug);
  const done = new Set(progress.map((p) => p.day));
  // Dates depend on the device's clock, so they wait for hydration.
  const now = ready ? new Date() : null;
  const todayNumber = now ? planDay(now) : null;
  const today = days.find((d) => d.day === todayNumber);
  const month = picked ?? (todayNumber ? planMonth(todayNumber) : 0);
  const allDates = library.progress.map((p) => p.at);
  const following = library.plan === slug;

  const toggle = (day: number) =>
    mutate(
      done.has(day)
        ? { type: "progress.remove", plan: slug, day }
        : {
            type: "progress.add",
            progress: { plan: slug, day, at: new Date().toISOString() },
          }
    );

  const passages = (d: PlanDayView) => (
    <span className="veni-plan-passages">
      {d.parts.map((p, i) =>
        p.href ? (
          <Link key={i} href={p.href}>
            {p.label}
          </Link>
        ) : (
          <span key={i}>{p.label}</span>
        )
      )}
    </span>
  );

  const check = (d: PlanDayView) => (
    <button
      className="veni-day-check"
      onClick={() => toggle(d.day)}
      aria-pressed={done.has(d.day)}
      aria-label={`${
        done.has(d.day) ? t.markNotDone : t.markDone
      }: ${t.dayNumber(d.day)}`}
      disabled={!ready}
    >
      {done.has(d.day) && <Check size={20} aria-hidden />}
    </button>
  );

  return (
    <main id="text" className="veni-page veni-plan">
      <Link href="/bible/plans" className="veni-link-btn veni-plan-back">
        <ChevronLeft size={18} aria-hidden /> {t.allPlans}
      </Link>
      <header className="veni-page-head">
        <div>
          <h1>{title}</h1>
          {description && <p className="veni-muted">{description}</p>}
        </div>
      </header>

      <button
        className="veni-plan-follow"
        aria-pressed={following}
        disabled={!ready}
        onClick={() =>
          mutate({ type: "plan.select", plan: following ? null : slug })
        }
      >
        {following ? t.stopPlan : t.usePlan}
      </button>

      {now && today && (
        <section className="veni-today">
          <div>
            <small>
              {t.today} · {dateLabel(today.day, lang)}
            </small>
            {passages(today)}
            {today.commentary && (
              <span className="veni-muted">{today.commentary}</span>
            )}
          </div>
          {check(today)}
        </section>
      )}

      {now && (
        <section className="veni-streak">
          <p>
            <strong>{t.streak(streak(allDates, now))}</strong>
            <span className="veni-muted">
              {t.daysDone(done.size, days.length)}
            </span>
          </p>
          <ol aria-label={t.lastSevenDays}>
            {lastSevenDays(allDates, now).map(({ date, done: read }) => (
              <li
                key={date.toISOString()}
                data-done={read || undefined}
                aria-label={`${new Intl.DateTimeFormat(locale(lang), {
                  weekday: "long",
                }).format(date)}${read ? " ✓" : ""}`}
              >
                <span aria-hidden>
                  {new Intl.DateTimeFormat(locale(lang), {
                    weekday: "narrow",
                  }).format(date)}
                </span>
              </li>
            ))}
          </ol>
          <progress value={done.size} max={days.length || 1} />
        </section>
      )}

      <label className="veni-month">
        <span className="veni-eyebrow">{t.month}</span>
        <select
          value={month}
          onChange={(e) => setPicked(Number(e.target.value))}
        >
          {Array.from({ length: 12 }, (_, m) => (
            <option key={m} value={m}>
              {new Intl.DateTimeFormat(locale(lang), {
                month: "long",
              }).format(new Date(2026, m, 1))}
            </option>
          ))}
        </select>
      </label>

      <ul className="veni-days">
        {days
          .filter((d) => planMonth(d.day) === month)
          .map((d) => (
            <li key={d.day} data-today={d.day === todayNumber || undefined}>
              <div>
                <small>{dateLabel(d.day, lang)}</small>
                {passages(d)}
                {d.commentary && (
                  <span className="veni-muted">{d.commentary}</span>
                )}
              </div>
              {check(d)}
            </li>
          ))}
      </ul>
    </main>
  );
}
