import type { Viewport } from "next";
import { cookies, headers } from "next/headers";
import {
  Gentium_Plus,
  Noto_Serif_Hebrew,
  Source_Serif_4,
} from "next/font/google";
import { tokensToCss } from "@/features/design/tokens";
import { ENABLED_LANGS } from "@/features/bible";
import { Nav } from "@/components/veni/Nav";
import { VeniFooter } from "@/components/veni/VeniFooter";
import { LibrarySync } from "@/components/veni/LibrarySync";
import { sessionUserId } from "@/server/user/http";
import {
  COOKIE,
  FONTS,
  SIZES,
  THEMES,
  langFromAcceptLanguage,
  pick,
} from "@/components/veni/prefs";
import "./veni.css";

const serif = Source_Serif_4({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-veni-serif",
  display: "swap",
});

// Polytonic Greek and pointed Hebrew with cantillation need fonts built for them.
const greek = Gentium_Plus({
  subsets: ["greek", "latin"],
  weight: ["400", "700"],
  variable: "--font-veni-greek",
  display: "swap",
});
const hebrew = Noto_Serif_Hebrew({
  subsets: ["hebrew"],
  variable: "--font-veni-hebrew",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function VeniLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jar = await cookies();
  const userId = await sessionUserId();
  const accept = (await headers()).get("accept-language");
  const theme = pick(jar.get(COOKIE.theme)?.value, THEMES, "auto");
  const size = pick(jar.get(COOKIE.size)?.value, SIZES, "M");
  const font = pick(jar.get(COOKIE.font)?.value, FONTS, "serif");
  const lang = pick(
    jar.get(COOKIE.lang)?.value,
    ENABLED_LANGS,
    langFromAcceptLanguage(accept)
  );

  return (
    <div
      id="veni-root"
      className={`veni ${serif.variable} ${greek.variable} ${hebrew.variable}`}
      data-theme={theme}
      data-size={size}
      data-font={font}
    >
      <style>{tokensToCss()}</style>
      <LibrarySync userId={userId} />
      <Nav defaultLang={lang} />
      <div className="veni-content">
        {children}
        <VeniFooter />
      </div>
    </div>
  );
}
