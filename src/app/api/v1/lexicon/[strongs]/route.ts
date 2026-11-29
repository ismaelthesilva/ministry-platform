import { jsonError, jsonOk } from "@/server/bible/http";
import { lexiconEntrySchema } from "@/server/original/schemas";
import { getLexicon } from "@/server/original/service";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ strongs: string }> }
) {
  const { strongs } = await ctx.params;
  const entry = await getLexicon(strongs);
  if (!entry)
    return jsonError(404, "No lexicon entry for this Strong's number.");
  return jsonOk(lexiconEntrySchema.parse(entry));
}
