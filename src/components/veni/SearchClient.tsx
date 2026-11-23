"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search as SearchIcon } from "lucide-react";
import {
  bookSlug,
  formatReference,
  normalizeText,
  parseReference,
  searchTerms,
  type Lang,
} from "@/features/bible";
import type { BooksResponse, SearchResponse } from "@/server/bible/schemas";
import { getStrings } from "./strings";

/** Wrap every matched word in <mark>. Works when accent-stripping keeps the length. */
function highlight(text: string, query: string) {
  const n = normalizeText(text);
  const terms = searchTerms(query);
  if (n.length !== text.length || terms.length === 0) return text;
  const ranges: [number, number][] = [];
  for (const t of terms) {
    for (let i = n.indexOf(t); i >= 0; i = n.indexOf(t, i + t.length))
      ranges.push([i, i + t.length]);
  }
  ranges.sort((x, y) => x[0] - y[0]);
  const parts: React.ReactNode[] = [];
  let at = 0;
  for (const [start, end] of ranges) {
    if (end <= at) continue;
    const from = Math.max(start, at);
    parts.push(
      text.slice(at, from),
      <mark key={from}>{text.slice(from, end)}</mark>
    );
    at = end;
  }
  parts.push(text.slice(at));
  return <>{parts}</>;
}

export function SearchClient({
  lang,
  books,
}: {
  lang: Lang;
  books: BooksResponse["books"];
}) {
  const t = getStrings(lang);
  const [q, setQ] = useState("");
  const [notes, setNotes] = useState(false);
  const [state, setState] = useState<
    | { status: "idle" }
    | { status: "loading" }
    | { status: "error" }
    | { status: "done"; data: SearchResponse }
  >({ status: "idle" });

  const query = q.trim();

  // Typed a reference like "Ap 22:20"? Offer a direct jump, if that chapter is published.
  const jump = useMemo(() => {
    const ref = parseReference(query, { lang });
    if (!ref) return null;
    const book = books.find((b) => b.id === ref.book);
    if (!book || !book.chapters.includes(ref.chapter)) return null;
    const hash = ref.verseStart ? `#v${ref.verseStart}` : "";
    return {
      label: formatReference(ref, lang),
      href: `/bible/${lang}/${bookSlug(ref.book, lang)}/${ref.chapter}${hash}`,
    };
  }, [query, lang, books]);

  useEffect(() => {
    if (query.length < 2) {
      setState({ status: "idle" });
      return;
    }
    let stale = false; // ignore answers to queries the reader has already typed past
    setState({ status: "loading" });
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/v1/bible/${lang}/search?q=${encodeURIComponent(query)}${
            notes ? "&notes=1" : ""
          }`
        );
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as SearchResponse;
        if (!stale) setState({ status: "done", data });
      } catch {
        if (!stale) setState({ status: "error" });
      }
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query, notes, lang]);

  return (
    <div className="veni-search">
      <label className="veni-search-box">
        <SearchIcon size={20} aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.searchPlaceholder}
          aria-label={t.searchTitle}
          autoFocus
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="search"
        />
      </label>
      <label className="veni-check">
        <input
          type="checkbox"
          checked={notes}
          onChange={(e) => setNotes(e.target.checked)}
        />
        {t.includeNotes}
      </label>

      {jump && (
        <Link href={jump.href} className="veni-jump">
          <span>{t.goTo(jump.label)}</span>
          <ArrowRight size={20} aria-hidden />
        </Link>
      )}

      <div aria-live="polite">
        {state.status === "idle" && (
          <p className="veni-muted">{t.searchHint}</p>
        )}
        {state.status === "error" && <p role="alert">{t.searchError}</p>}
        {state.status === "done" && (
          <>
            <p className="veni-muted">
              {state.data.results.length === 0
                ? t.noResults
                : t.results(state.data.results.length)}
            </p>
            <ul className="veni-results">
              {state.data.results.map((r) => (
                <li key={`${r.book}-${r.chapter}-${r.verse}`}>
                  <Link href={r.path}>
                    <strong>
                      {r.bookName} {r.chapter}:{r.verse}
                    </strong>
                    <span>{highlight(r.text, query)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
