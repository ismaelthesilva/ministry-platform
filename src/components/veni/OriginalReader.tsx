"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { BooksResponse } from "@/server/bible/schemas";
import type { OriginalChapter } from "@/server/original/schemas";
import { Picker } from "./Picker";
import { Settings } from "./Settings";
import { ViewSwitch } from "./ViewSwitch";
import { WordPanel, type StudyWord } from "./WordPanel";
import { getStrings } from "./strings";
import { useLocal } from "./useLocal";

/**
 * Greek or Hebrew text, one verse per row, with a short English gloss under
 * each word and the English verse beneath. Tap a word to study it.
 */
export function OriginalReader({
  data,
  books,
  english,
  englishHref,
  originalHref,
  prev,
  next,
}: {
  data: OriginalChapter;
  books: BooksResponse["books"];
  /** English verse text by verse number, for the line under each verse. */
  english: Record<number, string>;
  englishHref: string;
  originalHref: string;
  prev: { href: string; label: string } | null;
  next: { href: string; label: string } | null;
}) {
  const t = getStrings("en");
  const [glosses, setGlosses] = useLocal("veni:glosses", true);
  const [showEnglish, setShowEnglish] = useLocal("veni:original-english", true);
  const [open, setOpen] = useState<{
    word: StudyWord;
    container: HTMLElement | null;
  } | null>(null);

  const verses = useMemo(() => {
    const by = new Map<number, StudyWord[]>();
    for (const w of data.words)
      by.set(w.verse, [...(by.get(w.verse) ?? []), w]);
    return [...by.entries()];
  }, [data.words]);

  const script = data.lang === "grc" ? "grc" : "he";
  const label = data.lang === "grc" ? t.viewGreek : t.viewHebrew;

  return (
    <>
      <header className="veni-topbar">
        <Picker
          lang="en"
          books={books}
          current={{ book: data.book, chapter: data.chapter }}
          query="?view=original"
        />
        <div className="veni-topbar-end">
          <ViewSwitch
            lang="en"
            active="original"
            englishHref={englishHref}
            originalHref={originalHref}
            originalLang={data.lang}
          />
          <Settings lang="en" />
        </div>
      </header>

      <main id="text" className="veni-read veni-study" lang="en">
        <h1 className="veni-title">
          <span>{data.bookName}</span> {data.chapter}
          <em className="veni-title-sub"> · {label}</em>
        </h1>

        <div className="veni-study-tools">
          <button
            className="veni-toggle"
            aria-pressed={glosses}
            onClick={() => setGlosses((g) => !g)}
          >
            {t.glosses}
          </button>
          <button
            className="veni-toggle"
            aria-pressed={showEnglish}
            onClick={() => setShowEnglish((g) => !g)}
          >
            {t.englishLine}
          </button>
          <span className="veni-muted veni-study-hint">{t.tapWord}</span>
        </div>

        {verses.map(([verse, words]) => (
          <section className="veni-orig-verse" key={verse} id={`v${verse}`}>
            <span className="veni-orig-num">{verse}</span>
            <div className="veni-orig-body">
              <p
                className="veni-orig"
                dir={data.dir}
                lang={script}
                data-script={data.lang}
              >
                {words.map((w) => (
                  <button
                    key={w.position}
                    className="veni-word"
                    onClick={(e) =>
                      setOpen({
                        word: w,
                        container:
                          e.currentTarget.closest<HTMLElement>("#veni-root"),
                      })
                    }
                  >
                    <span className="veni-word-text">{w.text}</span>
                    {glosses && w.gloss && (
                      <span className="veni-word-sub" dir="ltr" lang="en">
                        {w.gloss}
                      </span>
                    )}
                  </button>
                ))}
              </p>
              {showEnglish && english[verse] && (
                <p className="veni-orig-en">{english[verse]}</p>
              )}
            </div>
          </section>
        ))}

        <nav className="veni-pagers" aria-label={t.chooseChapter}>
          {prev ? (
            <Link
              href={prev.href}
              className="veni-pager"
              data-dir="prev"
              rel="prev"
            >
              <ChevronLeft size={20} aria-hidden />
              <span>
                <small>{t.previous}</small>
                {prev.label}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={next.href}
              className="veni-pager"
              data-dir="next"
              rel="next"
            >
              <span>
                <small>{t.next}</small>
                {next.label}
              </span>
              <ChevronRight size={20} aria-hidden />
            </Link>
          ) : (
            <span />
          )}
        </nav>

        <footer className="veni-credit">
          <p>
            <strong>{t.sources}</strong>
          </p>
          {data.credits.map((c) => (
            <p key={c.code}>
              {c.name} · {c.license} ·{" "}
              <a href={c.url} target="_blank" rel="noreferrer">
                {c.attribution}
              </a>
              {c.notes && c.kind === "text" ? ` · ${c.notes}` : ""}
            </p>
          ))}
        </footer>
      </main>

      {open && (
        <WordPanel
          key={`${open.word.verse}-${open.word.position}`}
          word={open.word}
          lang={data.lang}
          dir={data.dir}
          morphology={data.morphology}
          container={open.container}
          onClose={() => setOpen(null)}
        />
      )}
    </>
  );
}
