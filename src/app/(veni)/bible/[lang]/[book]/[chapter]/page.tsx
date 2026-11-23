import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  bookSlug,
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

export const dynamic = "force-dynamic";

type Params = { lang: string; book: string; chapter: string };

async function resolve(params: Promise<Params>) {
  const p = await params;
  const lang = parseLang(p.lang);
  if (!lang) return null;
  const book = resolveBookParam(p.book, lang);
  const chapter = Number(p.chapter);
  if (!book || !isValidChapter({ book, chapter })) return null;
  // One canonical URL per chapter: /bible/pt/apocalipse/1
  const canonical = `/bible/${lang}/${bookSlug(book, lang)}/${chapter}`;
  const asked = `/bible/${p.lang}/${decodeURIComponent(p.book)}/${p.chapter}`;
  return { lang, book, chapter, canonical, redirect: canonical !== asked };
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
  const title = `${data.bookName} ${data.chapter} · Veni Bible`;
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
}: {
  params: Promise<Params>;
}) {
  const r = await resolve(params);
  if (!r) notFound();
  if (r.redirect) redirect(r.canonical);

  const otherLang: Lang = r.lang === "pt" ? "en" : "pt";
  const [data, { books }, otherOk] = await Promise.all([
    getChapter(r.lang, r.book, r.chapter),
    listBooks(r.lang),
    hasChapter(otherLang, r.book, r.chapter),
  ]);
  if (!data) notFound();

  return (
    <Reader
      key={`${r.lang}-${r.book}-${r.chapter}`}
      data={data}
      lang={r.lang}
      books={books}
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
