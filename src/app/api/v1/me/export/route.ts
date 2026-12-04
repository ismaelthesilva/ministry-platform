import { NextResponse } from "next/server";
import { jsonError } from "@/server/bible/http";
import { buildExport } from "@/server/user/export";
import { sessionUserId } from "@/server/user/http";

export const dynamic = "force-dynamic";

/** The signed-in member's own data as a JSON download. Session only. */
export async function GET() {
  const userId = await sessionUserId();
  if (!userId) return jsonError(401, "Sign in to export your data.");
  const data = await buildExport(userId);
  if (!data) return jsonError(404, "Account not found.");
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="veni-my-data.json"',
      "Cache-Control": "private, no-store",
    },
  });
}
