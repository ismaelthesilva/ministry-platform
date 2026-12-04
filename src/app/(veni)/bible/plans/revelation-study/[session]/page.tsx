import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { bookSlug } from "@/features/bible";
import {
  parseSessionNumber,
  STUDY_SESSION_COUNT,
  type StudyBlock,
} from "@/features/plans/study-plan";
import { getChapter } from "@/server/bible/service";
import { getStudySessionContent } from "@/server/plans/study";
import { commentaryAccess } from "@/server/access";
import { sessionUserId } from "@/server/user/http";
import { PremiumInterest } from "@/components/veni/plans/PremiumInterest";
import { veniLang } from "@/server/veni/lang";
import { account, getStrings } from "@/components/veni/strings";
import { RichText } from "@/components/veni/plans/RichText";
import { SessionControls } from "@/components/veni/plans/SessionControls";

export const dynamic = "force-dynamic";

type Params = { session: string };

/** The session header and, for members with access, the commentary. */
async function load(raw: string) {
  const n = parseSessionNumber(raw);
  if (!n) return null;
  const access = await commentaryAccess(await sessionUserId());
  const content = getStudySessionContent(n, access);
  return content ? { n, content } : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const found = await load((await params).session);
  if (!found) return {};
  return {
    title: `${found.content.session.title} · Revelation Bible Study · Veni Bible Study`,
    description: found.content.session.subtitle,
  };
}

function Block({ block }: { block: StudyBlock }) {
  switch (block.type) {
    case "heading":
      return <RichText as="h2" text={block.text} />;
    case "scripture":
      return (
        <RichText
          as="blockquote"
          className="veni-study-scripture"
          text={block.text}
        />
      );
    case "prayer":
      return (
        <RichText as="p" className="veni-study-prayer" text={block.text} />
      );
    default:
      return <RichText as="p" text={block.text} />;
  }
}

export default async function StudySessionPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const found = await load((await params).session);
  if (!found) notFound();
  const { n, content } = found;
  const { session } = content;
  const lang = await veniLang();
  const t = getStrings(lang);

  // The passage is read in VBT. Only published chapters are ever returned.
  const passage = await Promise.all(
    session.passage.ranges.map(async (r) => {
      const chapter = await getChapter("en", "REV", r.chapter);
      return {
        range: r,
        verses:
          chapter?.verses.filter((v) => v.verse >= r.from && v.verse <= r.to) ??
          [],
        version: chapter?.version.code ?? null,
      };
    })
  );

  return (
    <main id="text" className="veni-page veni-study-session">
      <Link href="/bible/plans/revelation-study" className="veni-link-btn">
        <ChevronLeft size={18} aria-hidden /> {t.allSessions}
      </Link>

      <header className="veni-page-head">
        <div>
          <small className="veni-eyebrow">
            {t.sessionNumber(n)} · {session.estimatedMinutes} min
          </small>
          <h1>{session.title}</h1>
          {session.subtitle && <p className="veni-muted">{session.subtitle}</p>}
        </div>
      </header>

      <section className="veni-study-passage" aria-label={t.passageLabel}>
        <h2>{session.passage.label}</h2>
        {passage.map(({ range, verses, version }) =>
          verses.length > 0 ? (
            <div key={`${range.chapter}:${range.from}`}>
              {verses.map((v) => (
                <p key={v.verse}>
                  <sup>{v.verse}</sup> {v.text}
                </p>
              ))}
              {version && <small className="veni-muted">{version}</small>}
            </div>
          ) : (
            <p key={`${range.chapter}:${range.from}`} className="veni-muted">
              {t.passageUnavailable}
            </p>
          )
        )}
        <p>
          {[...new Set(session.passage.ranges.map((r) => r.chapter))].map(
            (chapter) => (
              <Link
                key={chapter}
                href={`/bible/en/${bookSlug("REV", "en")}/${chapter}`}
                className="veni-link-btn"
              >
                {t.readFullChapter}: Revelation {chapter}
              </Link>
            )
          )}
        </p>
      </section>

      {content.access === "locked" ? (
        <section className="veni-upgrade">
          <h2>{account.lockedTitle}</h2>
          <p className="veni-muted">{account.lockedBody}</p>
          {content.teaser && <RichText as="p" text={content.teaser} />}
          <PremiumInterest />
          <Link href="/bible/plans/revelation-study" className="veni-link-btn">
            {account.backToPlan}
          </Link>
        </section>
      ) : (
        <>
          {content.access === "unlocked-launch" && (
            <p>
              <small className="veni-badge">{account.launchBadge}</small>
            </p>
          )}
          <article className="veni-study-commentary">
            {content.blocks.map((b, i) => (
              <Block key={i} block={b} />
            ))}
          </article>
        </>
      )}

      <p className="veni-muted veni-study-attribution">
        {t.provisionalCommentary} · <em>{t.commentarySource}</em>{" "}
        {t.commentaryBy}
      </p>

      <SessionControls
        lang={lang}
        session={n}
        previous={n > 1 ? n - 1 : null}
        next={n < STUDY_SESSION_COUNT ? n + 1 : null}
      />
    </main>
  );
}
