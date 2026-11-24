import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { ENABLED_LANGS } from "@/features/bible";
import { listBooks } from "@/server/bible/service";
import { COOKIE, langFromAcceptLanguage, pick } from "@/components/veni/prefs";
import { getStrings } from "@/components/veni/strings";
import { BookShelf } from "@/components/veni/BookShelf";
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

  return (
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

      <ContinueReading lang={lang} />

      <section>
        <h2 className="veni-eyebrow">{t.books}</h2>
        <BookShelf books={books} lang={lang} />
      </section>

      <BookmarksList lang={lang} />
    </main>
  );
}
