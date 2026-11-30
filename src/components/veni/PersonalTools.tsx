"use client";
import { useState } from "react";
import { Ban } from "lucide-react";
import type { Lang } from "@/features/bible";
import {
  HIGHLIGHT_COLORS,
  MAX_NOTE_LENGTH,
  type HighlightColor,
  type PersonalNote,
  type VerseRange,
} from "@/features/library/types";
import { mutate } from "./libraryStore";
import { getStrings } from "./strings";

export function HighlightPicker({
  lang,
  active,
  canClear,
  onPick,
}: {
  lang: Lang;
  active: HighlightColor | null;
  canClear: boolean;
  onPick: (color: HighlightColor | null) => void;
}) {
  const t = getStrings(lang);
  return (
    <div className="veni-swatches">
      {HIGHLIGHT_COLORS.map((c) => (
        <button
          key={c}
          data-hl={c}
          aria-pressed={active === c}
          aria-label={t.highlightWith(t.colors[c])}
          onClick={() => onPick(active === c ? null : c)}
        >
          <span aria-hidden />
        </button>
      ))}
      {canClear && (
        <button onClick={() => onPick(null)} aria-label={t.removeHighlight}>
          <Ban size={20} aria-hidden />
        </button>
      )}
    </div>
  );
}

export function NoteEditor({
  lang,
  range,
  note,
  onDone,
}: {
  lang: Lang;
  range: VerseRange;
  note?: PersonalNote;
  onDone: () => void;
}) {
  const t = getStrings(lang);
  const [text, setText] = useState(note?.text ?? "");
  const { book, chapter, verseStart, verseEnd } = range;
  const key = { book, chapter, verseStart, verseEnd };

  return (
    <form
      className="veni-note-editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        mutate({
          type: "note.set",
          note: {
            ...key,
            text: text.trim(),
            updatedAt: new Date().toISOString(),
          },
        });
        onDone();
      }}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={t.notePlaceholder}
        aria-label={t.myNote}
        maxLength={MAX_NOTE_LENGTH}
        rows={4}
        autoFocus
      />
      <div>
        {note && (
          <button
            type="button"
            onClick={() => {
              mutate({ type: "note.remove", range: key });
              onDone();
            }}
          >
            {t.deleteNote}
          </button>
        )}
        <button type="button" onClick={onDone}>
          {t.cancel}
        </button>
        <button type="submit" disabled={!text.trim()} data-primary>
          {t.save}
        </button>
      </div>
    </form>
  );
}
