"use client";
import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import {
  GROUPS,
  GROUP_ORDER,
  normalizeText,
  type Lang,
  type LiteratureGroup,
} from "@/features/bible";
import { useLocal } from "../useLocal";
import { getStrings } from "../strings";
import { BookGrid } from "./BookGrid";
import { FilterBar } from "./FilterBar";
import { GroupBanner } from "./GroupBanner";
import type { LibraryBook, LibraryView } from "./types";
import { ViewToggle } from "./ViewToggle";

/** Keep only values that are real group ids (storage can hold anything). */
const cleanGroups = (v: unknown): LiteratureGroup[] =>
  Array.isArray(v)
    ? v.filter((g): g is LiteratureGroup => GROUP_ORDER.includes(g))
    : [];

export function HomeLibrary({
  books,
  lang,
}: {
  books: LibraryBook[];
  lang: Lang;
}) {
  const t = getStrings(lang);
  const [storedView, setView] = useLocal<LibraryView>(
    "veni:home-view",
    "canonical"
  );
  const [storedGroups, setGroups] = useLocal<LiteratureGroup[]>(
    "veni:home-groups",
    []
  );
  const [query, setQuery] = useState("");

  const view: LibraryView = storedView === "type" ? "type" : "canonical";
  const selected = useMemo(() => cleanGroups(storedGroups), [storedGroups]);

  const counts = useMemo(() => {
    const c = {} as Record<LiteratureGroup, number>;
    for (const g of GROUP_ORDER) c[g] = 0;
    for (const b of books) c[b.group] += 1;
    return c;
  }, [books]);

  const byId = useMemo(() => new Map(books.map((b) => [b.id, b])), [books]);

  // Search hides non-matching books. Order is never touched.
  const matches = useMemo(() => {
    const q = normalizeText(query.trim());
    if (!q) return books;
    return books.filter((b) =>
      normalizeText(`${b.name} ${b.abbr} ${b.slug}`).includes(q)
    );
  }, [books, query]);

  const inSelection = (b: LibraryBook) =>
    selected.length === 0 ||
    selected.includes(b.group) ||
    (!!b.secondary && selected.includes(b.secondary));

  const toggle = (g: LiteratureGroup) =>
    setGroups(
      selected.includes(g) ? selected.filter((x) => x !== g) : [...selected, g]
    );

  const dim = (b: LibraryBook) => !inSelection(b);

  const testaments: ["OT" | "NT", string][] = [
    ["OT", t.oldTestament],
    ["NT", t.newTestament],
  ];

  const shown = matches.length;

  return (
    <section className="lit-library" aria-labelledby="lit-library-title">
      <h2 id="lit-library-title" className="lit-sr">
        {t.books}
      </h2>

      <div className="lit-search">
        <Search size={20} aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchBooks}
          aria-label={t.searchBooksLabel}
          autoComplete="off"
          enterKeyHint="search"
        />
        {query && (
          <button
            type="button"
            className="lit-search-clear"
            aria-label={t.clearFilters}
            onClick={() => setQuery("")}
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </div>

      <FilterBar
        label={t.filterByType}
        clearLabel={t.clearFilters}
        selected={selected}
        onToggle={toggle}
        onClear={() => setGroups([])}
        groups={GROUP_ORDER.map((g) => ({
          id: g,
          name: GROUPS[g].name[lang],
          purpose: GROUPS[g].shortPurpose[lang],
          count: counts[g],
        }))}
      />

      <div className="lit-bar">
        <ViewToggle
          view={view}
          onChange={setView}
          groupLabel={t.viewLabelHome}
          labels={{ canonical: t.canonicalOrder, type: t.byType }}
        />
        <p className="lit-count" aria-live="polite">
          {t.showingBooks(shown, books.length)}
        </p>
      </div>

      {shown === 0 && <p className="lit-empty">{t.noMatches}</p>}

      {view === "canonical" &&
        testaments.map(([testament, title]) => {
          const list = matches.filter((b) => b.testament === testament);
          if (list.length === 0) return null;
          return (
            <section key={testament} className="lit-section">
              <h3 className="lit-section-title">
                {title}
                <span>{t.booksCount(list.length)}</span>
              </h3>
              <BookGrid books={list} lang={lang} t={t} isDim={dim} />
            </section>
          );
        })}

      {view === "type" &&
        GROUP_ORDER.map((g) => {
          if (selected.length > 0 && !selected.includes(g)) return null;
          const list = matches.filter((b) => b.group === g);
          if (list.length === 0) return null;
          const info = GROUPS[g];
          return (
            <section
              key={g}
              className="lit-section lit-type"
              aria-labelledby={`type-${g}`}
            >
              <GroupBanner
                group={g}
                id={`type-${g}`}
                name={info.name[lang]}
                purpose={info.shortPurpose[lang]}
                examplesLabel={t.examples}
                examples={info.exampleBooks.flatMap(
                  (id) => byId.get(id)?.name ?? []
                )}
                howToReadLabel={t.howToRead}
                howToRead={info.howToRead[lang]}
                count={t.booksCount(counts[g])}
              />
              <BookGrid books={list} lang={lang} t={t} isDim={() => false} />
            </section>
          );
        })}
    </section>
  );
}
