"use server";
import { signOut } from "@/auth";
import prisma from "@/lib/prisma";
import { sessionUserId } from "@/server/user/http";

export async function signOutOfVeni() {
  await signOut({ redirect: false });
}

/** "Tell me when Premium opens": sets one flag on the signed-in member. */
export async function registerPremiumInterest(): Promise<"ok" | "error"> {
  const userId = await sessionUserId();
  if (!userId) return "error";
  try {
    await prisma.user.update({
      where: { id: userId },
      data: { premiumInterest: true },
      select: { id: true },
    });
    return "ok";
  } catch {
    return "error";
  }
}
