"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, ChevronLeft, X } from "lucide-react";
import type { Lang } from "@/features/bible";
import type { BooksResponse } from "@/server/bible/schemas";
import { getStrings } from "./strings";

type PickerBook = BooksResponse["books"][number];

/** Book then chapter chooser. A bottom sheet on phones, a centered panel on desktop. */
export function Picker({
  lang,
  books,
  current,
  query = "",
}: {
  lang: Lang;
  books: PickerBook[];
  current: { book: string; chapter: number };
  /** Appended to chapter links, e.g. "?view=original". */
  query?: string;
}) {
  const t = getStrings(lang);
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [bookId, setBookId] = useState<string | null>(null);
  // Portal into the themed wrapper so the sheet inherits theme variables.
  const [container, setContainer] = useState<HTMLElement | null>(null);

  const selected = books.find((b) => b.id === bookId) ?? null;
  const currentBook = books.find((b) => b.id === current.book);

  const go = (book: PickerBook, chapter: number) => {
    setOpen(false);
    router.push(`/bible/${lang}/${book.slug}/${chapter}${query}`);
  };

  const groups: [string, PickerBook[]][] = [
    [t.oldTestament, books.filter((b) => b.testament === "OT")],
    [t.newTestament, books.filter((b) => b.testament === "NT")],
  ];

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        if (o) setContainer(document.getElementById("veni-root"));
        setOpen(o);
        setBookId(o && books.length === 1 ? books[0].id : null);
      }}
    >
      <Dialog.Trigger className="veni-picker-trigger" aria-label={t.chooseBook}>
        <span>
          {currentBook?.name ?? current.book} {current.chapter}
        </span>
        <ChevronDown size={18} aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="veni-overlay" />
        <Dialog.Content className="veni-sheet" aria-describedby={undefined}>
          <header className="veni-sheet-head">
            {selected && books.length > 1 ? (
              <button
                className="veni-icon-btn"
                onClick={() => setBookId(null)}
                aria-label={t.back}
              >
                <ChevronLeft size={22} aria-hidden />
              </button>
            ) : (
              <span className="veni-icon-spacer" />
            )}
            <Dialog.Title>
              {selected ? selected.name : t.chooseBook}
            </Dialog.Title>
            <Dialog.Close className="veni-icon-btn" aria-label={t.close}>
              <X size={22} aria-hidden />
            </Dialog.Close>
          </header>

          <div className="veni-sheet-body">
            {!selected &&
              groups.map(([label, list]) =>
                list.length === 0 ? null : (
                  <section key={label}>
                    <h3 className="veni-eyebrow">{label}</h3>
                    <ul className="veni-book-list">
                      {list.map((b) => (
                        <li key={b.id}>
                          <button
                            onClick={() => setBookId(b.id)}
                            aria-current={b.id === current.book}
                          >
                            {b.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )
              )}

            {selected && (
              <ul className="veni-chapter-grid" aria-label={t.chooseChapter}>
                {Array.from(
                  { length: selected.totalChapters },
                  (_, i) => i + 1
                ).map((n) => {
                  const available = selected.chapters.includes(n);
                  const isCurrent =
                    selected.id === current.book && n === current.chapter;
                  return (
                    <li key={n}>
                      <button
                        disabled={!available}
                        aria-current={isCurrent ? "true" : undefined}
                        onClick={() => go(selected, n)}
                      >
                        {n}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
