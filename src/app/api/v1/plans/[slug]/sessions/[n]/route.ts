import { NextResponse } from "next/server";
import { parseSessionNumber } from "@/features/plans/study-plan";
import { commentaryAccess } from "@/server/access";
import { getStudySessionContent } from "@/server/plans/study";
import { sessionUserId } from "@/server/user/http";
import { jsonError } from "@/server/bible/http";

export const dynamic = "force-dynamic";

/**
 * One study session. The commentary is Premium: a locked member gets the
 * header and a one-paragraph teaser, never the blocks or notes.
 */
export async function GET(
  _req: Request,
  ctx: { params: Promise<{ slug: string; n: string }> }
) {
  const { slug, n: rawN } = await ctx.params;
  const n = parseSessionNumber(rawN);
  if (slug !== "revelation-study" || !n)
    return jsonError(404, "Unknown session.");
  const access = await commentaryAccess(await sessionUserId());
  const content = getStudySessionContent(n, access);
  if (!content) return jsonError(404, "Unknown session.");
  return NextResponse.json(content, {
    status: 200,
    headers: { "Cache-Control": "private, no-store" },
  });
}
