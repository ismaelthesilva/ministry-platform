import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { BOOKS, bookName } from "@/features/bible";
import { COUNTRY_CODES } from "@/features/profile/options";
import { getProfile } from "@/server/profile/service";
import { sessionUserId } from "@/server/user/http";
import { ProfileForm } from "@/components/veni/me/ProfileForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Profile · Veni Bible Study" };

export default async function ProfilePage() {
  const userId = await sessionUserId();
  if (!userId) redirect("/login?mode=register&callbackUrl=/bible/me/profile");
  const profile = await getProfile(userId);
  if (!profile) redirect("/login?mode=register");

  const names = new Intl.DisplayNames(["en"], { type: "region" });
  const countries = COUNTRY_CODES.map((code) => ({
    code,
    name: names.of(code) ?? code,
  })).sort((a, b) => a.name.localeCompare(b.name));
  const books = BOOKS.map((b) => ({ id: b.id, name: bookName(b.id, "en") }));

  return (
    <main id="text" className="veni-page veni-profile">
      <Link href="/bible/me" className="veni-link-btn">
        <ChevronLeft size={18} aria-hidden /> Me
      </Link>
      <header className="veni-page-head">
        <h1>Profile</h1>
      </header>
      <ProfileForm
        profile={{
          ...profile,
          marketingConsentAt: profile.marketingConsentAt?.toISOString() ?? null,
          profileUpdatedAt: profile.profileUpdatedAt?.toISOString() ?? null,
        }}
        countries={countries}
        books={books}
      />
    </main>
  );
}
