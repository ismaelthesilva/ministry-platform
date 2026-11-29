import type { ReaderSize, ThemeName } from "@/features/design/tokens";
import { ENABLED_LANGS, type Lang } from "@/features/bible";

export type ThemePref = ThemeName | "auto";
export type FontPref = "serif" | "sans";

export const THEMES: readonly ThemePref[] = ["auto", "light", "sepia", "dark"];
export const SIZES: readonly ReaderSize[] = ["S", "M", "L", "XL"];
export const FONTS: readonly FontPref[] = ["serif", "sans"];

export const COOKIE = {
  theme: "veni-theme",
  size: "veni-size",
  font: "veni-font",
  lang: "veni-lang",
} as const;

export function pick<T extends string>(
  v: string | undefined,
  allowed: readonly T[],
  fallback: T
): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

/** Cookies (not localStorage) so the server can render the right theme with no flash. */
export function setPref(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(
    value
  )}; path=/; max-age=31536000; samesite=lax`;
}

export function langFromAcceptLanguage(header: string | null): Lang {
  const guess: Lang = header?.toLowerCase().startsWith("pt") ? "pt" : "en";
  return ENABLED_LANGS.includes(guess) ? guess : ENABLED_LANGS[0];
}
