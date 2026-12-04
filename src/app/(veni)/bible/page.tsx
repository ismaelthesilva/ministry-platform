import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import {
  BOOKS,
  ENABLED_LANGS,
  bookAbbr,
  bookName,
  bookSlug,
  literatureOf,
  secondaryLiteratureOf,
} from "@/features/bible";
import { listBooks } from "@/server/bible/service";
import { COOKIE, langFromAcceptLanguage, pick } from "@/components/veni/prefs";
import { getStrings } from "@/components/veni/strings";
import { BrandLogo } from "@/components/veni/Brand";
import { LangSwitch } from "@/components/veni/LangSwitch";
import { BookmarksList, ContinueReading } from "@/components/veni/HomeSections";
import { HomeLibrary } from "@/components/veni/library/HomeLibrary";
import type { LibraryBook } from "@/components/veni/library/types";
import { Settings } from "@/components/veni/Settings";
import { WelcomeCard } from "@/components/veni/WelcomeCard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Veni Bible Study",
  description:
    "Veni Bible Study: read the Bible free, explore it by type of literature, and study the original Greek and Hebrew.",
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
  const published = new Set((await listBooks(lang)).books.map((b) => b.id));

  // All 66 books, in canonical order, each tagged with its literature group.
  const books: LibraryBook[] = BOOKS.map((b) => ({
    id: b.id,
    order: b.order,
    slug: bookSlug(b.id, lang),
    name: bookName(b.id, lang),
    abbr: bookAbbr(b.id, lang),
    testament: b.testament,
    chapters: b.chapters,
    group: literatureOf(b.id)!,
    secondary: secondaryLiteratureOf(b.id),
    available: published.has(b.id),
  }));

  return (
    <div className="veni-home-wrap">
      <main id="text" className="veni-page veni-home">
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

        <WelcomeCard />

        <ContinueReading lang={lang} />

        <HomeLibrary books={books} lang={lang} />

        <BookmarksList lang={lang} />
      </main>
    </div>
  );
}
