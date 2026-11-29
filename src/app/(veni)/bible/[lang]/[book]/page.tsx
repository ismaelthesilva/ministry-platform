import { notFound, redirect } from "next/navigation";
import { bookSlug } from "@/features/bible";
import { resolveBookParam } from "@/server/bible/service";
import { parseLang } from "@/server/bible/http";

export default async function BookIndex({
  params,
}: {
  params: Promise<{ lang: string; book: string }>;
}) {
  const p = await params;
  const lang = parseLang(p.lang);
  const book = lang && resolveBookParam(p.book, lang);
  if (!lang || !book) notFound();
  redirect(`/bible/${lang}/${bookSlug(book, lang)}/1`);
}
