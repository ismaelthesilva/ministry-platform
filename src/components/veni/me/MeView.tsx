"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download } from "lucide-react";
import { formatVerses, passagePath, type Lang } from "@/features/bible";
import type { VerseRange } from "@/features/library/types";
import { signOutOfVeni } from "@/server/veni/actions";
import { clearDevice, flush, readState, useDeviceState } from "../libraryStore";
import { BookmarksList } from "../HomeSections";
import { getStrings } from "../strings";

const verses = (r: VerseRange) =>
  Array.from(
    { length: r.verseEnd - r.verseStart + 1 },
    (_, i) => r.verseStart + i
  );

export function MeView({
  lang,
  account,
}: {
  lang: Lang;
  /** Name or email when signed in. */
  account: string | null;
}) {
  const t = getStrings(lang);
  const router = useRouter();
  const { library, outbox, owner, ready } = useDeviceState();
  const [leaving, setLeaving] = useState<"idle" | "busy" | "confirm">("idle");

  const link = (r: { book: string; chapter: number; verseStart?: number }) =>
    passagePath(r, lang);

  const signOut = async (force: boolean) => {
    setLeaving("busy");
    const current = readState();
    if (!force && current.owner && current.outbox.length > 0) {
      await flush(current.owner);
      if (readState().outbox.length > 0) {
        setLeaving("confirm");
        return;
      }
    }
    await signOutOfVeni();
    // Shared devices: nothing of this account stays behind.
    clearDevice();
    setLeaving("idle");
    router.refresh();
  };

  const exportData = () => {
    const blob = new Blob(
      [
        JSON.stringify(
          {
            app: "Veni Bible Study",
            exportedAt: new Date().toISOString(),
            ...library,
          },
          null,
          2
        ),
      ],
      { type: "application/json" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "veni-bible-study.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const highlights = [...library.highlights].reverse();
  const notes = [...library.notes].sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );

  return (
    <main id="text" className="veni-page veni-me">
      <header className="veni-page-head">
        <h1>{t.me}</h1>
      </header>

      <section className="veni-account">
        {account === null ? (
          <>
            <p>{t.guestIntro}</p>
            <Link href="/login?callbackUrl=/bible/me" className="veni-button">
              {t.signInOnly}
            </Link>{" "}
            <Link
              href="/login?mode=register&callbackUrl=/bible/me"
              className="veni-button"
            >
              {t.createAccount}
            </Link>
          </>
        ) : (
          <>
            <p>
              <strong>{t.signedInAs(account)}</strong>
              {ready && owner && (
                <span className="veni-muted" role="status">
                  {outbox.length ? t.pendingSync(outbox.length) : t.synced}
                </span>
              )}
            </p>
            {leaving === "confirm" ? (
              <>
                <p role="alert">{t.signOutPending(outbox.length)}</p>
                <button className="veni-button" onClick={() => signOut(true)}>
                  {t.signOutAnyway}
                </button>
                <button
                  className="veni-link-btn"
                  onClick={() => setLeaving("idle")}
                >
                  {t.cancel}
                </button>
              </>
            ) : (
              <button
                className="veni-button"
                disabled={leaving === "busy"}
                onClick={() => signOut(false)}
              >
                {t.signOut}
              </button>
            )}
          </>
        )}
      </section>

      <BookmarksList lang={lang} />

      {ready && (
        <>
          <section>
            <h2 className="veni-eyebrow">{t.myNotes}</h2>
            {notes.length === 0 ? (
              <p className="veni-muted">{t.noNotes}</p>
            ) : (
              <ul className="veni-saved">
                {notes.map((n) => (
                  <li
                    key={`${n.book}-${n.chapter}-${n.verseStart}-${n.verseEnd}`}
                  >
                    <Link href={link(n)}>
                      <strong>
                        {formatVerses(n.book, n.chapter, verses(n), lang)}
                      </strong>
                      <span>{n.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="veni-eyebrow">{t.myHighlights}</h2>
            {highlights.length === 0 ? (
              <p className="veni-muted">{t.noHighlights}</p>
            ) : (
              <ul className="veni-saved veni-saved-chips">
                {highlights.map((h) => (
                  <li key={`${h.book}-${h.chapter}-${h.verse}`}>
                    <Link href={link({ ...h, verseStart: h.verse })}>
                      <span className="veni-dot" data-hl={h.color} />
                      {formatVerses(h.book, h.chapter, [h.verse], lang)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h2 className="veni-eyebrow">{t.recentlyRead}</h2>
            {library.history.length === 0 ? (
              <p className="veni-muted">{t.noHistory}</p>
            ) : (
              <ul className="veni-saved veni-saved-chips">
                {library.history.slice(0, 12).map((h) => (
                  <li key={`${h.lang}-${h.book}-${h.chapter}`}>
                    <Link
                      href={passagePath(
                        { book: h.book, chapter: h.chapter },
                        h.lang
                      )}
                    >
                      {formatVerses(h.book, h.chapter, [], h.lang)}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <button className="veni-button" onClick={exportData}>
              <Download size={18} aria-hidden /> {t.exportData}
            </button>
            <p className="veni-muted">{t.exportHint}</p>
          </section>
        </>
      )}
    </main>
  );
}
