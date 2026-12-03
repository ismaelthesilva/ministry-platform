"use client";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { Lang } from "@/features/bible";
import { mutate, useDeviceState } from "../libraryStore";
import { getStrings } from "../strings";

const SLUG = "revelation-study" as const;

/** "Mark as done" for one session, plus previous / next. */
export function SessionControls({
  lang,
  session,
  previous,
  next,
}: {
  lang: Lang;
  session: number;
  previous: number | null;
  next: number | null;
}) {
  const t = getStrings(lang);
  const { library, ready } = useDeviceState();
  const done = library.progress.some(
    (p) => p.plan === SLUG && p.day === session
  );
  const toggle = () =>
    mutate(
      done
        ? { type: "progress.remove", plan: SLUG, day: session }
        : {
            type: "progress.add",
            progress: {
              plan: SLUG,
              day: session,
              at: new Date().toISOString(),
            },
          }
    );

  return (
    <nav className="veni-session-controls" aria-label={t.allSessions}>
      <button
        className="veni-plan-follow"
        aria-pressed={done}
        disabled={!ready}
        onClick={toggle}
      >
        {done && <Check size={18} aria-hidden />}{" "}
        {done ? t.markSessionNotDone : t.markSessionDone}
      </button>
      <div className="veni-session-nav">
        {previous ? (
          <Link
            href={`/bible/plans/${SLUG}/${previous}`}
            className="veni-link-btn"
          >
            <ChevronLeft size={18} aria-hidden /> {t.previousSession}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/bible/plans/${SLUG}/${next}`} className="veni-link-btn">
            {t.nextSession} <ChevronRight size={18} aria-hidden />
          </Link>
        ) : (
          <span />
        )}
      </div>
    </nav>
  );
}
