import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { ENABLED_LANGS } from "@/features/bible";
import { listBooks } from "@/server/bible/service";
import { COOKIE, langFromAcceptLanguage, pick } from "@/components/veni/prefs";
import { getStrings } from "@/components/veni/strings";
import { LangSwitch } from "@/components/veni/LangSwitch";
import { SearchClient } from "@/components/veni/SearchClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Search · Veni Bible Study" };

export default async function SearchPage() {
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
    <main id="text" className="veni-page">
      <header className="veni-page-head">
        <h1>{t.searchTitle}</h1>
        <LangSwitch lang={lang} />
      </header>
      <SearchClient key={lang} lang={lang} books={books} />
    </main>
  );
}
