import type { LibraryBook } from "./types";
import { BookTile } from "./BookTile";
import type { Strings } from "../strings";
import { GROUPS, type LiteratureGroup } from "@/features/bible";

/** Books in the order given (always canonical); never re-sorts. */
export function BookGrid({
  books,
  lang,
  t,
  isDim,
}: {
  books: LibraryBook[];
  lang: "en" | "pt";
  t: Strings;
  isDim: (b: LibraryBook) => boolean;
}) {
  return (
    <ol className="lit-grid">
      {books.map((b) => (
        <li key={b.id}>
          <BookTile
            book={b}
            lang={lang}
            dim={isDim(b)}
            chaptersLabel={t.chaptersCount(b.chapters)}
            numberLabel={t.bookNumber(b.order)}
            alsoLabel={
              b.secondary
                ? t.alsoGroup(GROUPS[b.secondary as LiteratureGroup].name[lang])
                : undefined
            }
            unavailableLabel={t.notAvailable}
          />
        </li>
      ))}
    </ol>
  );
}
