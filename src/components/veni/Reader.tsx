"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Link2,
  Copy,
  NotebookPen,
  StickyNote,
  X,
} from "lucide-react";
import {
  formatVerses,
  passageUrl,
  verseRuns,
  type Lang,
} from "@/features/bible";
import type { BooksResponse, ChapterResponse } from "@/server/bible/schemas";
import { Picker } from "./Picker";
import { Settings } from "./Settings";
import { ViewSwitch } from "./ViewSwitch";
import { COOKIE, setPref } from "./prefs";
import { getStrings } from "./strings";
import { sameRange } from "@/features/library/ops";
import type { HighlightColor } from "@/features/library/types";
import { mutate, useDeviceState } from "./libraryStore";
import { HighlightPicker, NoteEditor } from "./PersonalTools";

type Block = ChapterResponse["blocks"][number];
type Segment = Extract<Block, { segments: unknown }>["segments"][number];

export function Reader({
  data,
  lang,
  books,
  other,
  original = null,
}: {
  data: ChapterResponse;
  lang: Lang;
  books: BooksResponse["books"];
  /** The same passage in the other language, if published. */
  other: { lang: Lang; href: string } | null;
  /** Greek or Hebrew view of this chapter, when original text exists. */
  original?: {
    originalLang: "grc" | "hbo";
    englishHref: string;
    originalHref: string;
  } | null;
}) {
  const t = getStrings(lang);
  const [selected, setSelected] = useState<number[]>([]);
  const [flash, setFlash] = useState<"copy" | "link" | null>(null);
  const [showNote, setShowNote] = useState(false);
  const [writing, setWriting] = useState(false);
  const { library } = useDeviceState();
  const marks = library.bookmarks;
  const highlights = useMemo(
    () =>
      new Map(
        library.highlights
          .filter((h) => h.book === data.book && h.chapter === data.chapter)
          .map((h) => [h.verse, h.color])
      ),
    [library.highlights, data.book, data.chapter]
  );
  const myNotes = useMemo(
    () =>
      library.notes.filter(
        (n) => n.book === data.book && n.chapter === data.chapter
      ),
    [library.notes, data.book, data.chapter]
  );

  const notes = useMemo(
    () =>
      new Map(
        data.verses
          .filter((v) => v.note)
          .map((v) => [v.verse, v.note as string])
      ),
    [data.verses]
  );
  const verseText = useMemo(
    () => new Map(data.verses.map((v) => [v.verse, v.text])),
    [data.verses]
  );

  // Remember where the reader is, and their language.
  useEffect(() => {
    mutate({
      type: "history.visit",
      entry: {
        lang,
        book: data.book,
        chapter: data.chapter,
        at: new Date().toISOString(),
      },
    });
    setPref(COOKIE.lang, lang);
  }, [lang, data.book, data.chapter]);

  // Deep link (#v12): scroll to the verse and flash it. DOM only, no state.
  useEffect(() => {
    const m = window.location.hash.match(/^#v(\d+)$/);
    if (!m) return;
    const segs = document.querySelectorAll<HTMLElement>(
      `[data-verse="${m[1]}"]`
    );
    if (segs.length === 0) return;
    segs[0].scrollIntoView({ block: "center" });
    segs.forEach((el) => (el.dataset.flash = "true"));
    const timer = setTimeout(
      () => segs.forEach((el) => delete el.dataset.flash),
      2200
    );
    return () => clearTimeout(timer);
  }, []);

  const toggle = useCallback((verse: number) => {
    setWriting(false);
    setSelected((s) =>
      s.includes(verse)
        ? s.filter((v) => v !== verse)
        : [...s, verse].sort((a, b) => a - b)
    );
  }, []);

  const onTextClick = (e: React.MouseEvent) => {
    if (window.getSelection()?.toString()) return; // let people select text natively
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-verse]");
    if (el) toggle(Number(el.dataset.verse));
  };

  const runs = verseRuns(selected);
  const asMarks = runs.map(([a, b]) => ({
    lang,
    book: data.book,
    chapter: data.chapter,
    verseStart: a,
    verseEnd: b,
  }));
  const isMarked =
    asMarks.length > 0 &&
    asMarks.every((m) => marks.some((x) => sameRange(x, m)));
  const selectedNotes = selected.filter((v) => notes.has(v));

  const flashOnce = (kind: "copy" | "link") => {
    setFlash(kind);
    setTimeout(() => setFlash(null), 1800);
  };

  const copyText = async () => {
    const body = selected
      .map((v) => verseText.get(v))
      .filter(Boolean)
      .join(" ");
    const cite = formatVerses(data.book, data.chapter, selected, lang, true);
    try {
      await navigator.clipboard.writeText(`“${body}” (${cite}, VBT)`);
      flashOnce("copy");
    } catch {
      /* clipboard blocked */
    }
  };

  const copyLink = async () => {
    const first = runs[0]?.[0];
    const url = passageUrl(
      { book: data.book, chapter: data.chapter, verseStart: first },
      lang,
      window.location.origin
    );
    try {
      await navigator.clipboard.writeText(url);
      flashOnce("link");
    } catch {
      /* clipboard blocked */
    }
  };

  const toggleMark = () =>
    mutate(
      ...asMarks.map((m) =>
        isMarked
          ? { type: "bookmark.remove" as const, range: m }
          : { type: "bookmark.add" as const, bookmark: m }
      )
    );

  // One colour for the whole selection, if it has one.
  const colors = new Set(selected.map((v) => highlights.get(v) ?? null));
  const activeColor = colors.size === 1 ? [...colors][0] : null;
  const highlight = (color: HighlightColor | null) =>
    mutate(
      ...selected.map((verse) => ({
        type: "highlight.set" as const,
        book: data.book,
        chapter: data.chapter,
        verse,
        color,
      }))
    );

  // A note belongs to one verse or one unbroken range.
  const noteRange = runs.length === 1 ? asMarks[0] : null;
  const myNote = noteRange
    ? myNotes.find((n) => sameRange(n, noteRange))
    : undefined;
  const notesInSelection = myNotes.filter((n) =>
    selected.some((v) => v >= n.verseStart && v <= n.verseEnd)
  );

  const router = useRouter();
  const touch = useRef<{ x: number; y: number } | null>(null);
  const hrefFor = (ref: { book: string; chapter: number } | null) => {
    const target = ref && books.find((b) => b.id === ref.book);
    return target && ref && target.chapters.includes(ref.chapter)
      ? `/bible/${lang}/${target.slug}/${ref.chapter}`
      : null;
  };
  const onTouchStart = (e: React.TouchEvent) => {
    const p = e.touches[0];
    touch.current =
      e.touches.length === 1 ? { x: p.clientX, y: p.clientY } : null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const p = e.changedTouches[0];
    const dx = p.clientX - start.x;
    const dy = p.clientY - start.y;
    // A deliberate, mostly horizontal swipe; never while selecting text.
    if (Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2) return;
    if (window.getSelection()?.toString()) return;
    const href = hrefFor(dx < 0 ? data.next : data.prev);
    if (href) router.push(href);
  };

  const nav = (
    ref: { book: string; chapter: number } | null,
    dir: "prev" | "next"
  ) => {
    if (!ref) return <span />;
    const target = books.find((b) => b.id === ref.book);
    const ok = target?.chapters.includes(ref.chapter);
    const label = dir === "prev" ? t.previous : t.next;
    if (!target || !ok) return <span />;
    return (
      <Link
        href={`/bible/${lang}/${target.slug}/${ref.chapter}`}
        className="veni-pager"
        data-dir={dir}
        rel={dir}
      >
        {dir === "prev" && <ChevronLeft size={20} aria-hidden />}
        <span>
          <small>{label}</small>
          {target.name} {ref.chapter}
        </span>
        {dir === "next" && <ChevronRight size={20} aria-hidden />}
      </Link>
    );
  };

  const renderSegments = (segments: Segment[]) =>
    segments.map((seg, i) => {
      const isLast = !segments.slice(i + 1).some((s) => s.verse === seg.verse);
      return (
        <span
          key={i}
          data-verse={seg.verse}
          data-selected={selected.includes(seg.verse) || undefined}
          data-hl={highlights.get(seg.verse)}
          className="veni-seg-text"
        >
          {seg.startsVerse && (
            <sup className="veni-vnum">
              <button
                id={`v${seg.verse}`}
                aria-pressed={selected.includes(seg.verse)}
                aria-label={`${lang === "pt" ? "Versículo" : "Verse"} ${
                  seg.verse
                }${notes.has(seg.verse) ? ` (${t.note})` : ""}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggle(seg.verse);
                }}
              >
                {seg.verse}
              </button>
            </sup>
          )}
          {seg.text}
          {isLast && notes.has(seg.verse) && (
            <span className="veni-note-dot" aria-hidden />
          )}
          {isLast && myNotes.some((n) => n.verseEnd === seg.verse) && (
            <NotebookPen
              className="veni-my-note-mark"
              size={14}
              role="img"
              aria-label={t.myNote}
            />
          )}{" "}
        </span>
      );
    });

  // Group consecutive poetry lines so they share one block.
  const groups: (
    | Block
    | { type: "poetry-group"; lines: Extract<Block, { type: "poetry" }>[] }
  )[] = [];
  for (const b of data.blocks) {
    const last = groups[groups.length - 1];
    if (b.type === "poetry") {
      if (last && last.type === "poetry-group") last.lines.push(b);
      else groups.push({ type: "poetry-group", lines: [b] });
    } else groups.push(b);
  }

  return (
    <>
      <header className="veni-topbar">
        <Picker
          lang={lang}
          books={books}
          current={{ book: data.book, chapter: data.chapter }}
        />
        <div className="veni-topbar-end">
          {original && (
            <ViewSwitch lang={lang} active="english" {...original} />
          )}
          {other && (
            <Link
              href={other.href}
              className="veni-chip"
              hrefLang={other.lang}
              lang={other.lang}
            >
              {other.lang.toUpperCase()}
            </Link>
          )}
          <Settings lang={lang} />
        </div>
      </header>

      <main
        id="text"
        className="veni-read"
        lang={lang === "pt" ? "pt-BR" : "en"}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <h1 className="veni-title">
          <span>{data.bookName}</span> {data.chapter}
        </h1>

        <article className="veni-text" onClick={onTextClick}>
          {groups.map((g, i) => {
            if (g.type === "heading") return <h2 key={i}>{g.text}</h2>;
            if (g.type === "paragraph")
              return <p key={i}>{renderSegments(g.segments)}</p>;
            if (g.type === "poetry-group")
              return (
                <div key={i} className="veni-poetry">
                  {g.lines.map((l, j) => (
                    <span key={j} className="veni-line">
                      {renderSegments(l.segments)}
                    </span>
                  ))}
                </div>
              );
            return null;
          })}
        </article>

        <nav className="veni-pagers" aria-label={t.chooseChapter}>
          {nav(data.prev, "prev")}
          {nav(data.next, "next")}
        </nav>

        <footer className="veni-credit">
          <p>
            {data.version.name} (VBT) v{data.version.version}
            {data.version.copyright ? ` · ${data.version.copyright}` : ""}
            {data.version.license ? ` · ${data.version.license}` : ""}
          </p>
          {data.version.sourceText && (
            <p>
              {t.sourceText}: {data.version.sourceText}
            </p>
          )}
        </footer>
      </main>

      {selected.length > 0 && (
        <div
          className="veni-actions"
          role="region"
          aria-label={t.versesSelected(selected.length)}
        >
          {showNote && selectedNotes.length > 0 && (
            <div className="veni-note-panel">
              {selectedNotes.map((v) => (
                <p key={v}>
                  <strong>{v}</strong> {notes.get(v)}
                </p>
              ))}
            </div>
          )}
          {!writing &&
            notesInSelection.map((n) => (
              <div
                key={`${n.verseStart}-${n.verseEnd}`}
                className="veni-note-panel veni-my-note"
              >
                <p>
                  <strong>
                    {n.verseStart === n.verseEnd
                      ? n.verseStart
                      : `${n.verseStart}-${n.verseEnd}`}
                  </strong>{" "}
                  {n.text}
                </p>
              </div>
            ))}
          {writing && noteRange && (
            <NoteEditor
              key={`${noteRange.verseStart}-${noteRange.verseEnd}`}
              lang={lang}
              range={noteRange}
              note={myNote}
              onDone={() => setWriting(false)}
            />
          )}
          <HighlightPicker
            lang={lang}
            active={activeColor}
            canClear={selected.some((v) => highlights.has(v))}
            onPick={highlight}
          />
          <div className="veni-actions-row">
            <strong className="veni-actions-ref">
              {formatVerses(data.book, data.chapter, selected, lang, true)}
            </strong>
            <button onClick={copyText}>
              {flash === "copy" ? (
                <Check size={20} aria-hidden />
              ) : (
                <Copy size={20} aria-hidden />
              )}
              <span>{flash === "copy" ? t.copied : t.copy}</span>
            </button>
            <button onClick={copyLink}>
              {flash === "link" ? (
                <Check size={20} aria-hidden />
              ) : (
                <Link2 size={20} aria-hidden />
              )}
              <span>{flash === "link" ? t.copied : t.link}</span>
            </button>
            <button onClick={toggleMark} aria-pressed={isMarked}>
              {isMarked ? (
                <BookmarkCheck size={20} aria-hidden />
              ) : (
                <Bookmark size={20} aria-hidden />
              )}
              <span>{isMarked ? t.bookmarked : t.bookmark}</span>
            </button>
            {noteRange && (
              <button
                onClick={() => setWriting((w) => !w)}
                aria-pressed={writing}
              >
                <NotebookPen size={20} aria-hidden />
                <span>{t.myNote}</span>
              </button>
            )}
            {selectedNotes.length > 0 && (
              <button
                onClick={() => setShowNote((s) => !s)}
                aria-pressed={showNote}
              >
                <StickyNote size={20} aria-hidden />
                <span>{t.note}</span>
              </button>
            )}
            <button onClick={() => setSelected([])} aria-label={t.clear}>
              <X size={20} aria-hidden />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
