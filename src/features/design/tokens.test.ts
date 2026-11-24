import { describe, it, expect } from "vitest";
import { GENRES } from "@/features/bible";
import {
  genreColors,
  genrePalette,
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

describe("genre colors", () => {
  it("has a color for every genre", () => {
    expect(Object.keys(genrePalette).sort()).toEqual(
      GENRES.map((g) => g.id).sort()
    );
  });

  for (const theme of Object.keys(themes) as ThemeName[]) {
    const t = themes[theme];
    const colors = genreColors(theme);
    for (const [id, c] of Object.entries(colors)) {
      it(`${theme}/${id}: text on its tint and on the page is readable`, () => {
        expect(contrast(t.text, c.tint)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t.muted, c.tint)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.ink, c.tint)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.ink, t.bg)).toBeGreaterThanOrEqual(4.5);
        // Strips and dots are graphics: WCAG asks for 3:1.
        expect(contrast(c.accent, t.bg)).toBeGreaterThanOrEqual(3);
      });
    }
  }

  it("emits genre variables for each theme", () => {
    const css = tokensToCss();
    expect(css).toContain("--v-g-law:");
    expect(css).toContain("--v-g-apocalypse-tint:");
    expect(css).toContain("--v-g-gospels-ink:");
  });
});
