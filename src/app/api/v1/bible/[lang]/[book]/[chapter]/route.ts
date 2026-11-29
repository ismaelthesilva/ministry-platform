import { getChapter, resolveBookParam } from "@/server/bible/service";
import { chapterResponseSchema } from "@/server/bible/schemas";
import { jsonError, jsonOk, parseLang } from "@/server/bible/http";
import { isValidChapter } from "@/features/bible";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ lang: string; book: string; chapter: string }> }
) {
  const p = await ctx.params;
  const lang = parseLang(p.lang);
  if (!lang) return jsonError(400, "Unsupported language. Use 'pt' or 'en'.");

  const book = resolveBookParam(p.book, lang);
  const chapter = Number(p.chapter);
  if (!book || !isValidChapter({ book, chapter })) {
    return jsonError(404, "Unknown book or chapter.");
  }

  const data = await getChapter(lang, book, chapter);
  if (!data) return jsonError(404, "This chapter is not published.");
  return jsonOk(chapterResponseSchema.parse(data));
}
