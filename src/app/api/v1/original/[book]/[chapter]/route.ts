import { isValidChapter } from "@/features/bible";
import { jsonError, jsonOk } from "@/server/bible/http";
import { resolveBookParam } from "@/server/bible/service";
import { originalChapterSchema } from "@/server/original/schemas";
import { getOriginalChapter } from "@/server/original/service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ book: string; chapter: string }> }
) {
  const p = await ctx.params;
  const book = resolveBookParam(p.book, "en");
  const chapter = Number(p.chapter);
  if (!book || !isValidChapter({ book, chapter })) {
    return jsonError(404, "Unknown book or chapter.");
  }
  const data = await getOriginalChapter(book, chapter);
  if (!data) return jsonError(404, "Original text is not available here.");
  return jsonOk(originalChapterSchema.parse(data));
}
