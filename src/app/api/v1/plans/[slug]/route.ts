import { getPlan, parsePlanSlug } from "@/server/plans/service";
import { planSchema } from "@/server/plans/schemas";
import { jsonError, jsonOk } from "@/server/bible/http";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const slug = parsePlanSlug((await ctx.params).slug);
  const plan = slug ? await getPlan(slug, "en") : null;
  if (!plan) return jsonError(404, "Unknown plan.");
  return jsonOk(planSchema.parse(plan));
}
