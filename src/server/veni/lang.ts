import "server-only";
import { cookies, headers } from "next/headers";
import { ENABLED_LANGS, type Lang } from "@/features/bible";
import { COOKIE, langFromAcceptLanguage, pick } from "@/components/veni/prefs";

/** The reader's interface language: their saved choice, else the browser's. */
export async function veniLang(): Promise<Lang> {
  const jar = await cookies();
  const accept = (await headers()).get("accept-language");
  return pick(
    jar.get(COOKIE.lang)?.value,
    ENABLED_LANGS,
    langFromAcceptLanguage(accept)
  );
}
