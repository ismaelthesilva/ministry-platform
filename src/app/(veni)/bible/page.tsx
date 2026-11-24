import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import Link from "next/link";
import { ENABLED_LANGS } from "@/features/bible";
import { listBooks } from "@/server/bible/service";
import { COOKIE, langFromAcceptLanguage, pick } from "@/components/veni/prefs";
import { getStrings } from "@/components/veni/strings";
import { BrandLogo } from "@/components/veni/Brand";
import { LangSwitch } from "@/components/veni/LangSwitch";
import { BookmarksList, ContinueReading } from "@/components/veni/HomeSections";
import { Settings } from "@/components/veni/Settings";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Veni Bible",
  description: "Veni Bible Translation, free to read.",
};

export default async function BibleHome() {
  const jar = await cookies();
  const accept = (await headers()).get("accept-language");
  const lang = pick(
    jar.get(COOKIE.lang)?.value,
    ENABLED_LANGS,
    langFromAcceptLanguage(accept)
  );
  const t = getStrings(lang);
  const { books } = await listBooks(lang);

  const groups: [string, typeof books][] = [
    [t.oldTestament, books.filter((b) => b.testament === "OT")],
    [t.newTestament, books.filter((b) => b.testament === "NT")],
  ];

  return (
    <main id="text" className="veni-page">
      <header className="veni-page-head">
        <div className="veni-hero">
          <BrandLogo className="veni-hero-logo" priority />
          <div>
            <h1>{t.appName}</h1>
            <p className="veni-muted">{t.tagline}</p>
          </div>
        </div>
        <div className="veni-topbar-end">
          <LangSwitch lang={lang} />
          <Settings lang={lang} />
        </div>
      </header>

      <ContinueReading lang={lang} />

      <section>
        <h2 className="veni-eyebrow">{t.books}</h2>
        {books.length === 0 && <p className="veni-muted">{t.empty}</p>}
        {groups.map(([label, list]) =>
          list.length === 0 ? null : (
            <div key={label}>
              <h3 className="veni-subhead">{label}</h3>
              <ul className="veni-cards">
                {list.map((b) => (
                  <li key={b.id}>
                    <Link href={`/bible/${lang}/${b.slug}/1`}>
                      <strong>{b.name}</strong>
                      <span>
                        {b.chapters.length} / {b.totalChapters}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )
        )}
      </section>

      <BookmarksList lang={lang} />
    </main>
  );
}
