import { getPlan, parsePlanSlug } from "@/server/plans/service";
import { planSchema } from "@/server/plans/schemas";
import { getStudyPlanOutline } from "@/server/plans/study";
import { jsonError, jsonOk } from "@/server/bible/http";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string }> }
) {
  const slug = parsePlanSlug((await ctx.params).slug);
  if (slug === "revelation-study") {
    // The outline only. The commentary is served, gated, per session.
    const { sessions, parts, title, description } = getStudyPlanOutline();
    return jsonOk({
      slug,
      title,
      description,
      kind: "sequential",
      parts,
      sessions,
    });
  }
  const plan = slug ? await getPlan(slug) : null;
  if (!plan) return jsonError(404, "Unknown plan.");
  return jsonOk(planSchema.parse(plan));
}
