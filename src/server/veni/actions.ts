"use server";
import { signOut } from "@/auth";

export async function signOutOfVeni() {
  await signOut({ redirect: false });
}
