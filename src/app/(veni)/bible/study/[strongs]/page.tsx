import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { normalizeStrongs } from "@/features/bible";
import { findOccurrences, getLexicon } from "@/server/original/service";
import { getStrings } from "@/components/veni/strings";

export const dynamic = "force-dynamic";

const PAGE = 50;
type Props = {
  params: Promise<{ strongs: string }>;
  searchParams: Promise<{ offset?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const strongs = normalizeStrongs((await params).strongs);
  return {
    title: strongs ? `${strongs} · Veni Bible Study` : "Veni Bible Study",
  };
}

/** Concordance: every use of one Hebrew or Greek word, with the English verse. */
export default async function StudyPage({ params, searchParams }: Props) {
  const t = getStrings("en");
  const strongs = normalizeStrongs((await params).strongs);
  if (!strongs) notFound();
  const offset = Math.max(0, Number((await searchParams).offset) || 0);

  const [entry, uses] = await Promise.all([
    getLexicon(strongs),
    findOccurrences(strongs, { offset, limit: PAGE }),
  ]);
  if (!entry || !uses) notFound();

  const script = entry.lang === "grc" ? "grc" : "he";
  const base = `/bible/study/${entry.strongs}`;
  const to = Math.min(uses.total, offset + PAGE);

  return (
    <main className="veni-read veni-concordance">
      <p className="veni-eyebrow">
        {t.usesOf} {entry.strongs}
      </p>
      <h1 className="veni-concordance-title">
        <span
          lang={script}
          dir={entry.lang === "hbo" ? "rtl" : "ltr"}
          className="veni-word-big"
        >
          {entry.lemma}
        </span>
        {entry.translit && (
          <span className="veni-word-translit"> {entry.translit}</span>
        )}
      </h1>
      {entry.gloss && <p className="veni-def-gloss">{entry.gloss}</p>}
      {entry.definition && (
        <details className="veni-details">
          <summary>{t.definition}</summary>
          <p className="veni-def">{entry.definition}</p>
        </details>
      )}
      <p className="veni-muted">
        {uses.total === 0 ? "0" : `${offset + 1}–${to} ${t.of} ${uses.total}`}
      </p>

      <ol className="veni-uses">
        {uses.results.map((u, i) => (
          <li key={`${u.book}.${u.chapter}.${u.verse}.${i}`}>
            <Link
              className="veni-use-ref"
              href={`${u.path.split("#")[0]}?view=original#v${u.verse}`}
            >
              {u.bookName} {u.chapter}:{u.verse}
            </Link>
            <span
              className="veni-use-word"
              lang={script}
              dir={entry.lang === "hbo" ? "rtl" : "ltr"}
            >
              {u.word}
            </span>
            {u.gloss && <span className="veni-muted"> {u.gloss}</span>}
            {u.text && <p className="veni-use-text">{u.text}</p>}
          </li>
        ))}
      </ol>

      <nav className="veni-pagers">
        {offset > 0 ? (
          <Link
            className="veni-pager"
            data-dir="prev"
            href={`${base}?offset=${Math.max(0, offset - PAGE)}`}
          >
            <span>
              <small>{t.previous}</small>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {to < uses.total ? (
          <Link
            className="veni-pager"
            data-dir="next"
            href={`${base}?offset=${offset + PAGE}`}
          >
            <span>
              <small>{t.next}</small>
            </span>
          </Link>
        ) : (
          <span />
        )}
      </nav>

      <footer className="veni-credit">
        <p>
          {entry.source.name} · {entry.source.license} ·{" "}
          <a href={entry.source.url} target="_blank" rel="noreferrer">
            {entry.source.attribution}
          </a>
        </p>
      </footer>
    </main>
  );
}
