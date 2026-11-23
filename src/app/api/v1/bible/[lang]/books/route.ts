import { listBooks } from "@/server/bible/service";
import { booksResponseSchema } from "@/server/bible/schemas";
import { jsonError, jsonOk, parseLang } from "@/server/bible/http";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ lang: string }> }
) {
  const lang = parseLang((await ctx.params).lang);
  if (!lang) return jsonError(400, "Unsupported language. Use 'pt' or 'en'.");
  return jsonOk(booksResponseSchema.parse(await listBooks(lang)));
}
