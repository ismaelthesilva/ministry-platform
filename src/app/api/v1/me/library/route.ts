import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { syncRequestSchema } from "@/features/library/schemas";
import { jsonError } from "@/server/bible/http";
import { applyLibraryOps, getLibrary } from "@/server/user/service";
import { sessionUserId } from "@/server/user/http";

export const dynamic = "force-dynamic";

const PRIVATE = { "Cache-Control": "private, no-store" };

/** The session's user, only if the account still exists. */
async function currentUser(): Promise<string | null> {
  const id = await sessionUserId();
  if (!id) return null;
  return (await prisma.user.count({ where: { id } })) ? id : null;
}

export async function GET() {
  const userId = await currentUser();
  if (!userId) return jsonError(401, "Sign in to sync.");
  return NextResponse.json(await getLibrary(userId), { headers: PRIVATE });
}

/**
 * Apply queued changes and return the merged library. `x-veni-user` is the
 * account the device queued them for: if the cookie now belongs to someone
 * else (another tab switched accounts), nothing is written.
 */
export async function POST(req: Request) {
  // A JSON content type cannot be sent cross-site without a CORS preflight.
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    return jsonError(415, "Send JSON.");
  }
  const userId = await currentUser();
  if (!userId) return jsonError(401, "Sign in to sync.");
  if (req.headers.get("x-veni-user") !== userId) {
    return jsonError(409, "These changes belong to another account.");
  }

  const body = syncRequestSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return jsonError(400, "Invalid changes.");

  await applyLibraryOps(userId, body.data.ops);
  return NextResponse.json(await getLibrary(userId), { headers: PRIVATE });
}
