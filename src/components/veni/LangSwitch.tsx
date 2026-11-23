"use client";
import { useRouter } from "next/navigation";
import type { Lang } from "@/features/bible";
import { COOKIE, setPref } from "./prefs";

/** PT | EN toggle for pages whose language is a preference, not part of the URL. */
export function LangSwitch({ lang }: { lang: Lang }) {
  const router = useRouter();
  return (
    <div className="veni-seg" role="group" aria-label="Language / Idioma">
      {(["pt", "en"] as const).map((l) => (
        <button
          key={l}
          aria-pressed={lang === l}
          onClick={() => {
            setPref(COOKIE.lang, l);
            router.refresh();
          }}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
