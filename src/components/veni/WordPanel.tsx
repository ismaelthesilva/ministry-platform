"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import {
  expansionPairs,
  morphParts,
  type OriginalLang,
} from "@/features/bible";
import type {
  LexiconResponse,
  OriginalChapter,
} from "@/server/original/schemas";
import { getStrings } from "./strings";

export type StudyWord = OriginalChapter["words"][number];

type Load =
  | { state: "loading" }
  | { state: "none" }
  | { state: "ready"; entry: LexiconResponse };

/**
 * Word study sheet: the word, its grammar, the lexicon entry and a link to every
 * use. Remounted per word (see `key`) so state resets without effects.
 */
export function WordPanel({
  word,
  lang,
  dir,
  morphology,
  container,
  onClose,
}: {
  word: StudyWord;
  lang: OriginalLang;
  dir: "ltr" | "rtl";
  morphology: Record<string, string>;
  container: HTMLElement | null;
  onClose: () => void;
}) {
  const t = getStrings("en");
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [more, setMore] = useState(false);

  useEffect(() => {
    let stale = false;
    if (!word.strongs) return;
    fetch(`/api/v1/lexicon/${word.strongs}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((entry: LexiconResponse | null) => {
        if (!stale)
          setLoad(entry ? { state: "ready", entry } : { state: "none" });
      })
      .catch(() => {
        if (!stale) setLoad({ state: "none" });
      });
    return () => {
      stale = true;
    };
  }, [word.strongs]);

  const parts = word.morph ? morphParts(word.morph, lang) : [];
  const entry = load.state === "ready" ? load.entry : null;
  const definition = entry?.definition ?? "";
  const long = definition.length > 420;

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="veni-overlay" />
        <Dialog.Content
          className="veni-sheet veni-word-sheet"
          aria-describedby={undefined}
        >
          <header className="veni-sheet-head">
            <span className="veni-icon-spacer" />
            <Dialog.Title>{t.word}</Dialog.Title>
            <Dialog.Close className="veni-icon-btn" aria-label={t.close}>
              <X size={22} aria-hidden />
            </Dialog.Close>
          </header>

          <div className="veni-sheet-body">
            <div className="veni-word-hero">
              <span
                className="veni-word-big"
                dir={dir}
                lang={lang === "grc" ? "grc" : "he"}
              >
                {word.text}
              </span>
              {word.translit && (
                <span className="veni-word-translit">{word.translit}</span>
              )}
              {word.gloss && (
                <span className="veni-word-gloss">{word.gloss}</span>
              )}
            </div>

            <dl className="veni-facts">
              {word.lemma && (
                <>
                  <dt>{t.lemma}</dt>
                  <dd lang={lang === "grc" ? "grc" : "he"}>{word.lemma}</dd>
                </>
              )}
              {word.strongs && (
                <>
                  <dt>{t.strongsNo}</dt>
                  <dd>{word.strongs}</dd>
                </>
              )}
            </dl>

            {parts.length > 0 && (
              <section>
                <h3 className="veni-eyebrow">{t.grammar}</h3>
                {parts.map((code) => {
                  const ex = morphology[code];
                  return (
                    <dl className="veni-facts" key={code}>
                      {ex ? (
                        expansionPairs(ex).map(([k, v], i) => (
                          <div key={i} className="veni-fact">
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                          </div>
                        ))
                      ) : (
                        <div className="veni-fact">
                          <dt>{code}</dt>
                          <dd />
                        </div>
                      )}
                    </dl>
                  );
                })}
              </section>
            )}

            {word.strongs && (
              <section>
                <h3 className="veni-eyebrow">{t.definition}</h3>
                {load.state === "loading" && (
                  <p className="veni-muted">{t.loading}</p>
                )}
                {load.state === "none" && (
                  <p className="veni-muted">{t.noEntry}</p>
                )}
                {entry && (
                  <>
                    {entry.gloss && (
                      <p className="veni-def-gloss">{entry.gloss}</p>
                    )}
                    {definition && (
                      <p
                        className="veni-def"
                        data-clamped={long && !more ? "" : undefined}
                      >
                        {definition}
                      </p>
                    )}
                    {long && (
                      <button
                        className="veni-link-btn"
                        onClick={() => setMore((m) => !m)}
                      >
                        {more ? t.showLess : t.showMore}
                      </button>
                    )}
                    <Link
                      className="veni-continue veni-study-link"
                      href={`/bible/study/${entry.strongs}`}
                      onClick={onClose}
                    >
                      <span>{t.findAll(entry.occurrences)}</span>
                    </Link>
                    <p className="veni-fineprint">
                      {entry.source.name} · {entry.source.attribution} ·{" "}
                      {entry.source.license}
                    </p>
                  </>
                )}
              </section>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
