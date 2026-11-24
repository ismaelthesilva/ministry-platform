import { z } from "zod";
import { jsonError, jsonOk } from "@/server/bible/http";
import { occurrencesSchema } from "@/server/original/schemas";
import { findOccurrences } from "@/server/original/service";

export const dynamic = "force-dynamic";

const query = z.object({
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function GET(
  req: Request,
  ctx: { params: Promise<{ strongs: string }> }
) {
  const { strongs } = await ctx.params;
  const q = query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!q.success) return jsonError(400, "Invalid offset or limit.");
  const data = await findOccurrences(strongs, q.data);
  if (!data)
    return jsonError(400, "Not a Strong's number (e.g. G0976, H7225G).");
  return jsonOk(occurrencesSchema.parse(data));
}
