/**
 * Single source of truth for Veni's look. Pure data, no React or DOM, so the
 * future React Native app can import it. The web turns it into CSS variables
 * with `tokensToCss()`.
 */
export const themes = {
  light: {
    bg: "#fbfaf7",
    surface: "#ffffff",
    text: "#1c1b1a",
    muted: "#6b675f",
    border: "#e6e2d9",
    accent: "#1d4e89",
    accentText: "#ffffff",
    highlight: "#fff1b8",
    selection: "#dce8f7",
    heading: "#14284b",
    gold: "#c9a24b",
    cream: "#fbf6e9",
    sky: "#e6f0fa",
  },
  sepia: {
    bg: "#f4ecd8",
    surface: "#faf4e4",
    text: "#3b3226",
    muted: "#6e5f49",
    border: "#e0d3b6",
    accent: "#1d4e89",
    accentText: "#ffffff",
    highlight: "#f6dc8c",
    selection: "#e5d6ae",
    heading: "#3b2f1d",
    gold: "#b08a3c",
    cream: "#f4ecd8",
    sky: "#e7e3d0",
  },
  dark: {
    bg: "#141517",
    surface: "#1d1f22",
    text: "#e7e5e0",
    muted: "#9a978f",
    border: "#2c2f33",
    accent: "#8db4e6",
    accentText: "#10151c",
    highlight: "#5c4d12",
    selection: "#26364d",
    heading: "#e9e7e2",
    gold: "#d4b25e",
    cream: "#15171a",
    sky: "#18202c",
  },
} as const;

export type ThemeName = keyof typeof themes;

/** Reader text sizes in px. */
export const readerSizes = { S: 17, M: 19, L: 21, XL: 24 } as const;
export type ReaderSize = keyof typeof readerSizes;

export const layout = {
  /** Comfortable reading column, in characters. */
  measure: "65ch",
  radius: { sm: "8px", md: "12px", lg: "20px" },
  tabBarHeight: "56px",
  railWidth: "76px",
  railWidthWide: "232px",
} as const;

/**
 * The seven literature types (ids match `GROUP_ORDER` in features/bible).
 * Mid-tone brand colours; each theme derives its own tint, text and ribbon
 * colours from them, and the tests check the contrast of every pair.
 */
export const literaturePalette = {
  wisdom: "#5e8b2d",
  historical: "#1f6fb5",
  law: "#b8921e",
  poetic: "#5b4b9a",
  epistles: "#1b8a7e",
  prophetic: "#d9661f",
  apocalyptic: "#2c3e9e",
} as const;
export type LiteratureColorId = keyof typeof literaturePalette;

const toRgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb: number[]) =>
  "#" + rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");

/** Blend `b` into `a` by `pct` (0..1), per channel, like CSS color-mix in sRGB. */
export function mix(a: string, b: string, pct: number): string {
  const [x, y] = [toRgb(a), toRgb(b)];
  return toHex(x.map((c, i) => c + (y[i] - c) * pct));
}

/** WCAG contrast ratio between two #rrggbb colours. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = toRgb(hex).map((v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export interface LiteratureColors {
  /** Medallion glyphs, top bands, dots. Not used for body text. */
  base: string;
  /** Soft background for cards and intro panels. */
  tint: string;
  /** Group-coloured text on the page or on the tint. */
  ink: string;
  /** Solid ribbon behind white text. */
  ribbon: string;
}

/** Darken `base` just enough that white text on it reaches 4.5:1. */
function ribbonFor(base: string): string {
  for (let k = 0; k <= 0.9; k += 0.02) {
    const c = mix(base, "#000000", k);
    if (contrastRatio("#ffffff", c) >= 4.6) return c;
  }
  return "#000000";
}

/**
 * Move `color` toward black (light themes) or white (dark theme) only as far as
 * needed to reach `min` contrast on `bg`. Colours that already pass are kept.
 */
function withContrast(color: string, bg: string, min: number, toward: string) {
  for (let k = 0; k <= 1; k += 0.02) {
    const c = mix(color, toward, k);
    if (contrastRatio(c, bg) >= min) return c;
  }
  return toward;
}

export function literatureColors(
  theme: ThemeName
): Record<LiteratureColorId, LiteratureColors> {
  const t = themes[theme];
  const dark = theme === "dark";
  return Object.fromEntries(
    (Object.keys(literaturePalette) as LiteratureColorId[]).map((id) => {
      const raw = literaturePalette[id];
      const lifted = dark ? mix(raw, "#ffffff", 0.3) : raw;
      // Graphics need 3:1 against the page background in every theme.
      const base = withContrast(lifted, t.bg, 3, dark ? "#ffffff" : "#000000");
      return [
        id,
        {
          base,
          tint: mix(t.surface, base, 0.1),
          ink: dark ? mix(base, "#ffffff", 0.35) : mix(raw, "#000000", 0.42),
          ribbon: ribbonFor(raw),
        },
      ];
    })
  ) as Record<LiteratureColorId, LiteratureColors>;
}

const literatureVars = (theme: ThemeName) =>
  Object.fromEntries(
    Object.entries(literatureColors(theme)).flatMap(([id, c]) => [
      [`l-${id}`, c.base],
      [`l-${id}-tint`, c.tint],
      [`l-${id}-ink`, c.ink],
      [`l-${id}-ribbon`, c.ribbon],
    ])
  );

const camelToKebab = (s: string) =>
  s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const vars = (t: Record<string, string>) =>
  Object.entries(t)
    .map(([k, v]) => `--v-${camelToKebab(k)}:${v};`)
    .join("");

/** CSS for the `.veni` scope. `data-theme="auto"` follows the OS. */
export function tokensToCss(): string {
  const sizes = Object.entries(readerSizes)
    .map(([k, px]) => `.veni[data-size="${k}"]{--v-read-size:${px}px;}`)
    .join("");
  return [
    `.veni{${vars({
      ...themes.light,
      ...literatureVars("light"),
    })}--v-measure:${layout.measure};--v-radius-sm:${
      layout.radius.sm
    };--v-radius-md:${layout.radius.md};--v-radius-lg:${
      layout.radius.lg
    };--v-tab-h:${layout.tabBarHeight};--v-rail:${
      layout.railWidth
    };--v-rail-wide:${layout.railWidthWide};--v-read-size:${readerSizes.M}px;}`,
    `.veni[data-theme="light"]{${vars({
      ...themes.light,
      ...literatureVars("light"),
    })}}`,
    `.veni[data-theme="sepia"]{${vars({
      ...themes.sepia,
      ...literatureVars("sepia"),
    })}}`,
    `.veni[data-theme="dark"]{${vars({
      ...themes.dark,
      ...literatureVars("dark"),
    })}}`,
    `@media (prefers-color-scheme: dark){.veni[data-theme="auto"]{${vars({
      ...themes.dark,
      ...literatureVars("dark"),
    })}}}`,
    sizes,
  ].join("\n");
}
