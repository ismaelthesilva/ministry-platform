import Link from "next/link";
import type { Lang } from "@/features/bible";
import { getStrings } from "./strings";

/** English | Greek or Hebrew. Plain links, so the view is shareable and Back works. */
export function ViewSwitch({
  lang,
  active,
  englishHref,
  originalHref,
  originalLang,
}: {
  lang: Lang;
  active: "english" | "original";
  englishHref: string;
  originalHref: string;
  originalLang: "grc" | "hbo";
}) {
  const t = getStrings(lang);
  const item = (key: "english" | "original", href: string, label: string) => (
    <Link
      href={href}
      replace
      aria-current={active === key ? "page" : undefined}
      prefetch={false}
    >
      {label}
    </Link>
  );
  return (
    <nav className="veni-seg veni-seg-links" aria-label={t.viewLabel}>
      {item("english", englishHref, t.viewEnglish)}
      {item(
        "original",
        originalHref,
        originalLang === "grc" ? t.viewGreek : t.viewHebrew
      )}
    </nav>
  );
}
