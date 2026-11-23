import { resolveBookParam, search } from "@/server/bible/service";
import {
  searchQuerySchema,
  searchResponseSchema,
} from "@/server/bible/schemas";
import { jsonError, jsonOk, parseLang } from "@/server/bible/http";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ lang: string }> }
) {
  const lang = parseLang((await ctx.params).lang);
  if (!lang) return jsonError(400, "Unsupported language. Use 'pt' or 'en'.");

  const url = new URL(req.url);
  const parsed = searchQuerySchema.safeParse(
    Object.fromEntries(url.searchParams)
  );
  if (!parsed.success)
    return jsonError(400, "Query 'q' must be 2 to 100 characters.");

  const book = parsed.data.book
    ? resolveBookParam(parsed.data.book, lang)
    : undefined;
  if (parsed.data.book && !book) return jsonError(400, "Unknown book.");

  const res = await search(lang, parsed.data.q, {
    book: book ?? undefined,
    includeNotes: parsed.data.notes === "1",
  });
  return jsonOk(searchResponseSchema.parse(res));
}
