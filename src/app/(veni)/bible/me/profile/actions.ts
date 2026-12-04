"use server";
import { signOut } from "@/auth";
import prisma from "@/lib/prisma";
import { fieldErrors, profileSchema } from "@/features/profile/schema";
import { saveProfile } from "@/server/profile/service";
import { sessionUserId } from "@/server/user/http";

export type ProfileState =
  | undefined
  | {
      status: "saved" | "error";
      errors?: Record<string, string>;
      /** What was submitted, so a failed save does not wipe the form. */
      values?: Record<string, string>;
    };

const GENERIC = "We could not save your profile. Please try again.";

export async function updateProfile(
  _prev: ProfileState,
  formData: FormData
): Promise<ProfileState> {
  // The user is always the session's user, never an id from the request.
  const userId = await sessionUserId();
  if (!userId)
    return { status: "error", errors: { form: "Please sign in again." } };

  const values: Record<string, string> = {};
  for (const [k, v] of formData.entries())
    if (typeof v === "string") values[k] = v;

  const parsed = profileSchema().safeParse(values);
  if (!parsed.success) {
    return { status: "error", errors: fieldErrors(parsed.error), values };
  }
  try {
    const ok = await saveProfile(userId, parsed.data);
    return ok
      ? { status: "saved", values }
      : { status: "error", errors: { form: GENERIC }, values };
  } catch {
    // Not logged: the error may carry profile values.
    return { status: "error", errors: { form: GENERIC }, values };
  }
}

export type DeleteState =
  | undefined
  | { status: "deleted" | "error"; error?: string };

/** Deletes the account after the member types their email. Relations cascade. */
export async function deleteAccount(
  _prev: DeleteState,
  formData: FormData
): Promise<DeleteState> {
  const userId = await sessionUserId();
  if (!userId) return { status: "error", error: "Please sign in again." };
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  const typed = String(formData.get("confirmEmail") ?? "")
    .trim()
    .toLowerCase();
  if (!user?.email || typed !== user.email.toLowerCase()) {
    return {
      status: "error",
      error: "Type your account email exactly to confirm.",
    };
  }
  try {
    await prisma.user.delete({ where: { id: userId }, select: { id: true } });
  } catch {
    return {
      status: "error",
      error: "We could not delete the account. Please try again.",
    };
  }
  await signOut({ redirect: false });
  return { status: "deleted" };
}
