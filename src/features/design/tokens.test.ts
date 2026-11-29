import { describe, it, expect } from "vitest";
import { GROUP_ORDER } from "@/features/bible";
import {
  literatureColors,
  literaturePalette,
  themes,
  tokensToCss,
  type ThemeName,
} from "./tokens";

/** WCAG relative luminance contrast ratio. */
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("design tokens", () => {
  for (const [name, t] of Object.entries(themes)) {
    it(`${name}: text, muted and accent meet WCAG AA on the page background`, () => {
      expect(contrast(t.text, t.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.muted, t.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.accent, t.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.accentText, t.accent)).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("emits CSS for every theme, auto mode and size", () => {
    const css = tokensToCss();
    expect(css).toContain('.veni[data-theme="sepia"]');
    expect(css).toContain('.veni[data-theme="dark"]');
    expect(css).toContain("prefers-color-scheme: dark");
    expect(css).toContain("--v-accent-text:");
    expect(css).toContain('.veni[data-size="XL"]');
  });
});

describe("page palette", () => {
  for (const [name, t] of Object.entries(themes)) {
    it(`${name}: heading and muted text are readable on the cream-to-sky gradient`, () => {
      for (const bg of [t.cream, t.sky]) {
        expect(contrast(t.heading, bg)).toBeGreaterThanOrEqual(7);
        expect(contrast(t.text, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t.muted, bg)).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});

describe("literature colors", () => {
  it("has a color for every literature group", () => {
    expect(Object.keys(literaturePalette).sort()).toEqual(
      [...GROUP_ORDER].sort()
    );
  });

  it("keeps apocalyptic indigo clearly apart from historical blue", () => {
    const [a, b] = [
      literaturePalette.historical,
      literaturePalette.apocalyptic,
    ];
    const d = (i: number) =>
      parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16);
    expect(Math.hypot(d(1), d(3), d(5))).toBeGreaterThan(50);
  });

  for (const theme of Object.keys(themes) as ThemeName[]) {
    const t = themes[theme];
    const colors = literatureColors(theme);
    for (const [id, c] of Object.entries(colors)) {
      it(`${theme}/${id}: every text and graphic pairing meets WCAG`, () => {
        // text on the soft tint, and group-coloured text on page and gradient
        expect(contrast(t.text, c.tint)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t.muted, c.tint)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.ink, c.tint)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.ink, t.cream)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.ink, t.sky)).toBeGreaterThanOrEqual(4.5);
        // white text on the solid ribbon
        expect(contrast("#ffffff", c.ribbon)).toBeGreaterThanOrEqual(4.5);
        // dots, bands and glyphs are graphics: 3:1 on the page
        expect(contrast(c.base, t.bg)).toBeGreaterThanOrEqual(3);
      });
    }
  }

  it("emits literature and page variables", () => {
    const css = tokensToCss();
    for (const v of [
      "--v-l-law:",
      "--v-l-apocalyptic-tint:",
      "--v-l-wisdom-ink:",
      "--v-l-prophetic-ribbon:",
      "--v-heading:",
      "--v-gold:",
      "--v-cream:",
      "--v-sky:",
    ])
      expect(css).toContain(v);
  });
});
