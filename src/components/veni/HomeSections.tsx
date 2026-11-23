"use client";
import Link from "next/link";
import { ArrowRight, Trash2 } from "lucide-react";
import { formatVerses, passagePath, type Lang } from "@/features/bible";
import { getStrings } from "./strings";
import { sameBookmark, useBookmarks, useLastRead } from "./useLocal";

export function ContinueReading({ lang }: { lang: Lang }) {
  const t = getStrings(lang);
  const [last, , ready] = useLastRead();
  if (!ready || !last) return null;
  return (
    <section>
      <Link href={last.path} className="veni-continue">
        <span>
          <small>{t.continueReading}</small>
          <strong>
            {formatVerses(last.book, last.chapter, [], last.lang)}
          </strong>
        </span>
        <ArrowRight size={22} aria-hidden />
      </Link>
    </section>
  );
}

export function BookmarksList({ lang }: { lang: Lang }) {
  const t = getStrings(lang);
  const [marks, setMarks, ready] = useBookmarks();
  if (!ready) return null;
  return (
    <section>
      <h2 className="veni-eyebrow">{t.bookmarks}</h2>
      {marks.length === 0 ? (
        <p className="veni-muted">{t.noBookmarks}</p>
      ) : (
        <ul className="veni-bookmarks">
          {[...marks].reverse().map((m) => {
            const verses = Array.from(
              { length: m.verseEnd - m.verseStart + 1 },
              (_, i) => m.verseStart + i
            );
            const label = formatVerses(m.book, m.chapter, verses, m.lang);
            return (
              <li
                key={`${m.lang}-${m.book}-${m.chapter}-${m.verseStart}-${m.verseEnd}`}
              >
                <Link
                  href={passagePath(
                    {
                      book: m.book,
                      chapter: m.chapter,
                      verseStart: m.verseStart,
                    },
                    m.lang
                  )}
                >
                  {label} <small>{m.lang.toUpperCase()}</small>
                </Link>
                <button
                  onClick={() =>
                    setMarks((all) => all.filter((x) => !sameBookmark(x, m)))
                  }
                  aria-label={`${t.clear}: ${label}`}
                >
                  <Trash2 size={18} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
