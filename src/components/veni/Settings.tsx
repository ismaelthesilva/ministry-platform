"use client";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Type, X } from "lucide-react";
import type { Lang } from "@/features/bible";
import {
  COOKIE,
  FONTS,
  SIZES,
  THEMES,
  pick,
  setPref,
  type FontPref,
  type ThemePref,
} from "./prefs";
import type { ReaderSize } from "@/features/design/tokens";
import { getStrings } from "./strings";

/** Reading preferences. Applied straight to the themed wrapper and saved in cookies. */
export function Settings({ lang }: { lang: Lang }) {
  const t = getStrings(lang);
  const [open, setOpen] = useState(false);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [theme, setTheme] = useState<ThemePref>("auto");
  const [size, setSize] = useState<ReaderSize>("M");
  const [font, setFont] = useState<FontPref>("serif");

  const onOpenChange = (o: boolean) => {
    if (o) {
      const root = document.getElementById("veni-root");
      setContainer(root);
      if (root) {
        setTheme(pick(root.dataset.theme, THEMES, "auto"));
        setSize(pick(root.dataset.size, SIZES, "M"));
        setFont(pick(root.dataset.font, FONTS, "serif"));
      }
    }
    setOpen(o);
  };

  const apply = (
    key: "theme" | "size" | "font",
    value: string,
    cookie: string
  ) => {
    document.getElementById("veni-root")?.setAttribute(`data-${key}`, value);
    setPref(cookie, value);
  };

  const themeLabel: Record<ThemePref, string> = {
    auto: t.themeAuto,
    light: t.themeLight,
    sepia: t.themeSepia,
    dark: t.themeDark,
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Trigger className="veni-icon-btn" aria-label={t.settings}>
        <Type size={22} aria-hidden />
      </Dialog.Trigger>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="veni-overlay" />
        <Dialog.Content
          className="veni-sheet veni-sheet-small"
          aria-describedby={undefined}
        >
          <header className="veni-sheet-head">
            <span className="veni-icon-spacer" />
            <Dialog.Title>{t.settings}</Dialog.Title>
            <Dialog.Close className="veni-icon-btn" aria-label={t.close}>
              <X size={22} aria-hidden />
            </Dialog.Close>
          </header>
          <div className="veni-sheet-body veni-settings">
            <div>
              <h3 className="veni-eyebrow">{t.textSize}</h3>
              <div
                className="veni-seg veni-seg-wide"
                role="group"
                aria-label={t.textSize}
              >
                {SIZES.map((s) => (
                  <button
                    key={s}
                    aria-pressed={size === s}
                    onClick={() => {
                      setSize(s);
                      apply("size", s, COOKIE.size);
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3 className="veni-eyebrow">{t.typeface}</h3>
              <div
                className="veni-seg veni-seg-wide"
                role="group"
                aria-label={t.typeface}
              >
                {FONTS.map((f) => (
                  <button
                    key={f}
                    aria-pressed={font === f}
                    onClick={() => {
                      setFont(f);
                      apply("font", f, COOKIE.font);
                    }}
                  >
                    {f === "serif" ? t.serif : t.sans}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3 className="veni-eyebrow">{t.theme}</h3>
              <div
                className="veni-seg veni-seg-wide"
                role="group"
                aria-label={t.theme}
              >
                {THEMES.map((th) => (
                  <button
                    key={th}
                    aria-pressed={theme === th}
                    onClick={() => {
                      setTheme(th);
                      apply("theme", th, COOKIE.theme);
                    }}
                  >
                    {themeLabel[th]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
