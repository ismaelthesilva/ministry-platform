import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  ENABLED_LANGS,
  bookSlug,
  bookName,
  nextChapter,
  originalLangOf,
  prevChapter,
  isValidChapter,
  passagePath,
  type Lang,
} from "@/features/bible";
import {
  getChapter,
  hasChapter,
  listBooks,
  resolveBookParam,
} from "@/server/bible/service";
import { parseLang } from "@/server/bible/http";
import { Reader } from "@/components/veni/Reader";
import { OriginalReader } from "@/components/veni/OriginalReader";
import { getOriginalChapter } from "@/server/original/service";

export const dynamic = "force-dynamic";

type Params = { lang: string; book: string; chapter: string };

async function resolve(params: Promise<Params>) {
  const p = await params;
  const asked = parseLang(p.lang);
  if (!asked) return null;
  // A language that is not enabled yet redirects to the first enabled one.
  const lang = ENABLED_LANGS.includes(asked) ? asked : ENABLED_LANGS[0];
  const book = resolveBookParam(p.book, asked);
  const chapter = Number(p.chapter);
  if (!book || !isValidChapter({ book, chapter })) return null;
  // One canonical URL per chapter: /bible/pt/apocalipse/1
  const canonical = `/bible/${lang}/${bookSlug(book, lang)}/${chapter}`;
  const requested = `/bible/${p.lang}/${decodeURIComponent(p.book)}/${
    p.chapter
  }`;
  return { lang, book, chapter, canonical, redirect: canonical !== requested };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const r = await resolve(params);
  if (!r) return {};
  const data = await getChapter(r.lang, r.book, r.chapter);
  if (!data) return {};
  const title = `${data.bookName} ${data.chapter} · Veni Bible Study`;
  return {
    title,
    description: data.verses[0]?.text.slice(0, 160),
    alternates: { canonical: r.canonical },
    openGraph: {
      title,
      description: data.verses[0]?.text.slice(0, 160),
      type: "article",
    },
  };
}

export default async function ChapterPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ view?: string }>;
}) {
  const r = await resolve(params);
  if (!r) notFound();
  if (r.redirect) redirect(r.canonical);

  // Greek/Hebrew study view lives on the same URL: ?view=original
  const originalLang = r.lang === "en" ? originalLangOf(r.book) : null;
  const switchLinks = originalLang && {
    originalLang,
    englishHref: r.canonical,
    originalHref: `${r.canonical}?view=original`,
  };
  if ((await searchParams).view === "original" && switchLinks) {
    const [orig, english, { books }] = await Promise.all([
      getOriginalChapter(r.book, r.chapter),
      getChapter(r.lang, r.book, r.chapter),
      listBooks(r.lang),
    ]);
    if (orig) {
      const ref = (c: { book: string; chapter: number } | null) => {
        const b = c && books.find((x) => x.id === c.book);
        return c && b
          ? {
              href: `/bible/${r.lang}/${b.slug}/${c.chapter}?view=original`,
              label: `${bookName(c.book, r.lang)} ${c.chapter}`,
            }
          : null;
      };
      return (
        <OriginalReader
          key={`orig-${r.book}-${r.chapter}`}
          data={orig}
          books={books}
          english={Object.fromEntries(
            (english?.verses ?? []).map((v) => [v.verse, v.text])
          )}
          englishHref={switchLinks.englishHref}
          originalHref={switchLinks.originalHref}
          prev={ref(prevChapter({ book: r.book, chapter: r.chapter }))}
          next={ref(nextChapter({ book: r.book, chapter: r.chapter }))}
        />
      );
    }
    redirect(r.canonical); // no original text for this chapter
  }

  const otherLang: Lang = r.lang === "pt" ? "en" : "pt";
  const [data, { books }, otherOk] = await Promise.all([
    getChapter(r.lang, r.book, r.chapter),
    listBooks(r.lang),
    ENABLED_LANGS.includes(otherLang)
      ? hasChapter(otherLang, r.book, r.chapter)
      : false,
  ]);
  if (!data) notFound();

  return (
    <Reader
      key={`${r.lang}-${r.book}-${r.chapter}`}
      data={data}
      lang={r.lang}
      books={books}
      original={switchLinks}
      other={
        otherOk
          ? {
              lang: otherLang,
              href: passagePath(
                { book: r.book, chapter: r.chapter },
                otherLang
              ),
            }
          : null
      }
    />
  );
}
