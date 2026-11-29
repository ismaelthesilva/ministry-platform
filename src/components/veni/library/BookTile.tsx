import Link from "next/link";
import type { LiteratureGroup } from "@/features/bible";
import { GroupIcon } from "@/components/icons/literature/GroupIcon";
import { groupVars } from "./GroupChip";
import type { LibraryBook } from "./types";

export function BookTile({
  book,
  lang,
  dim,
  chaptersLabel,
  numberLabel,
  alsoLabel,
  unavailableLabel,
}: {
  book: LibraryBook;
  lang: string;
  dim: boolean;
  chaptersLabel: string;
  numberLabel: string;
  /** "Also: Historical" for books with a second group. */
  alsoLabel?: string;
  unavailableLabel: string;
}) {
  const inner = (
    <>
      <span className="lit-tile-top">
        <GroupIcon group={book.group} size={30} />
        {book.secondary && (
          <span className="lit-also" title={alsoLabel}>
            <GroupIcon group={book.secondary as LiteratureGroup} size={20} />
            <span className="lit-sr">{alsoLabel}</span>
          </span>
        )}
        <span className="lit-tile-order" aria-label={numberLabel}>
          {book.order}
        </span>
      </span>
      <strong className="lit-tile-name">{book.name}</strong>
      <span className="lit-tile-meta">
        {book.available ? chaptersLabel : unavailableLabel}
      </span>
    </>
  );

  return book.available ? (
    <Link
      className="lit-tile"
      style={groupVars(book.group)}
      data-dim={dim || undefined}
      href={`/bible/${lang}/${book.slug}/1`}
    >
      {inner}
    </Link>
  ) : (
    <div
      className="lit-tile"
      style={groupVars(book.group)}
      data-dim={dim || undefined}
      aria-disabled="true"
    >
      {inner}
    </div>
  );
}
