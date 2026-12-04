"use server";

import { signIn } from "@/auth";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { hash } from "bcryptjs";
import { headers } from "next/headers";
import { afterSignIn } from "@/lib/redirect";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { CONSENT_VERSION } from "@/features/profile/options";

const TOO_MANY = (sec: number) =>
  `Too many attempts. Please try again in ${Math.ceil(sec / 60)} minute(s).`;

export async function loginWithCredentials(
  prevState: { error?: string } | undefined,
  formData: FormData
) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  // Stopgap limiter (see src/lib/rate-limit.ts): 8 tries per IP + email / 15 min.
  const limit = rateLimit(
    `login:${clientIp(await headers())}:${email.trim().toLowerCase()}`,
    8,
    15 * 60_000
  );
  if (!limit.ok) return { error: TOO_MANY(limit.retryAfterSec) };

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes("CredentialsSignin") ||
        error.message.includes("credentials"))
    ) {
      return { error: "Invalid email or password." };
    }
    throw error;
  }

  redirect(afterSignIn(formData.get("callbackUrl")));
}

export async function registerAccount(
  prevState: { error?: string } | undefined,
  formData: FormData
) {
  const name = (formData.get("name") as string)?.trim();
  const email = (formData.get("email") as string)?.trim().toLowerCase();
  const password = formData.get("password") as string;

  if (!name || !email || !password) {
    return { error: "All fields are required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Please enter a valid email address." };
  }
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters." };
  }
  if (formData.get("terms") !== "on") {
    return {
      error:
        "Please confirm you are at least 16 and accept the Terms and Privacy Policy.",
    };
  }

  // Stopgap limiter (see src/lib/rate-limit.ts): per IP, and per IP + email.
  const ip = clientIp(await headers());
  const byIp = rateLimit(`register:${ip}`, 10, 60 * 60_000);
  const byEmail = rateLimit(`register:${ip}:${email}`, 5, 60 * 60_000);
  if (!byIp.ok || !byEmail.ok) {
    return {
      error: TOO_MANY(Math.max(byIp.retryAfterSec, byEmail.retryAfterSec)),
    };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const passwordHash = await hash(password, 12);
  const now = new Date();
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      termsAcceptedAt: now,
      ageConfirmedAt: now,
      consentVersion: CONSENT_VERSION,
    },
    select: { id: true },
  });

  await signIn("credentials", { email, password, redirect: false });
  // New members land on the home page, which invites them to add details.
  redirect("/bible?welcome=1");
}

// Kept for future re-activation (requires enabling Resend provider in auth.ts first).
// Restore the (prevState, formData) signature and body when re-enabling.
export async function sendMagicLink() {
  return { error: "Email login is not available yet." };
}
