import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { veniLang } from "@/server/veni/lang";
import { MeView } from "@/components/veni/me/MeView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Me · Veni Bible Study" };

export default async function MePage() {
  const session = await auth();
  // The proxy already sends visitors to sign-up; this is the safety net.
  if (!session?.user) redirect("/login?mode=register&callbackUrl=/bible/me");
  return (
    <MeView
      lang={await veniLang()}
      account={{
        name: session.user.name ?? "",
        email: session.user.email ?? "",
      }}
    />
  );
}
