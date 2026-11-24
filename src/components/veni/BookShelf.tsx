import Link from "next/link";
import { GENRES, type Lang } from "@/features/bible";
import type { BooksResponse } from "@/server/bible/schemas";
import { GenreJump } from "./GenreJump";
import { getStrings } from "./strings";

type Book = BooksResponse["books"][number];

/** The canon grouped by literary type, each type with its own colour. */
export function BookShelf({ books, lang }: { books: Book[]; lang: Lang }) {
  const t = getStrings(lang);
  const byId = new Map(books.map((b) => [b.id, b]));

  const sections = GENRES.map((g) => ({
    genre: g,
    list: g.books.flatMap((id) => byId.get(id) ?? []),
  })).filter((s) => s.list.length > 0);

  if (sections.length === 0) return <p className="veni-muted">{t.empty}</p>;

  const testaments: ["OT" | "NT", string][] = [
    ["OT", t.oldTestament],
    ["NT", t.newTestament],
  ];

  return (
    <div className="veni-shelf">
      <GenreJump
        label={t.jumpTo}
        items={sections.map((s) => ({
          id: s.genre.id,
          label: s.genre.name[lang],
        }))}
      />

      {testaments.map(([testament, title]) => {
        const group = sections.filter((s) => s.genre.testament === testament);
        if (group.length === 0) return null;
        const count = group.reduce((n, s) => n + s.list.length, 0);
        return (
          <section key={testament} className="veni-testament">
            <h2 className="veni-testament-title">
              {title}
              <span>{t.booksCount(count)}</span>
            </h2>

            {group.map(({ genre, list }) => (
              <section
                key={genre.id}
                id={`genre-${genre.id}`}
                className="veni-genre"
                aria-labelledby={`genre-${genre.id}-title`}
                style={
                  {
                    "--g": `var(--v-g-${genre.id})`,
                    "--gt": `var(--v-g-${genre.id}-tint)`,
                    "--gi": `var(--v-g-${genre.id}-ink)`,
                  } as React.CSSProperties
                }
              >
                <header className="veni-genre-head">
                  <span className="veni-genre-bar" aria-hidden />
                  <div>
                    <h3 id={`genre-${genre.id}-title`}>{genre.name[lang]}</h3>
                    <p>{genre.blurb[lang]}</p>
                  </div>
                  <span className="veni-genre-count">
                    {t.booksCount(list.length)}
                  </span>
                </header>

                <ul className="veni-books">
                  {list.map((b) => (
                    <li key={b.id}>
                      <Link
                        className="veni-book"
                        href={`/bible/${lang}/${b.slug}/1`}
                      >
                        <span className="veni-book-abbr">{b.abbr}</span>
                        <strong>{b.name}</strong>
                        <span className="veni-book-meta">
                          {b.chapters.length === b.totalChapters
                            ? t.chaptersCount(b.totalChapters)
                            : t.chaptersPartial(
                                b.chapters.length,
                                b.totalChapters
                              )}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </section>
        );
      })}
    </div>
  );
}
