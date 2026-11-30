import type { Metadata } from "next";
import { auth } from "@/auth";
import { veniLang } from "@/server/veni/lang";
import { MeView } from "@/components/veni/me/MeView";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Me · Veni Bible Study" };

export default async function MePage() {
  const session = await auth();
  return (
    <MeView
      lang={await veniLang()}
      account={
        session?.user ? session.user.name ?? session.user.email ?? "" : null
      }
    />
  );
}
