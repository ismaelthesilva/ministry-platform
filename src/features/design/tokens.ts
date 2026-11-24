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
 * One mid-tone colour per literary genre (ids match `GENRES` in features/bible).
 * Spread around the colour wheel so neighbours are easy to tell apart. Per-theme
 * accent, tint and ink are derived below, then checked for contrast in tests.
 */
export const genrePalette = {
  law: "#b5502b",
  history: "#a8761a",
  wisdom: "#5f8a2e",
  "major-prophets": "#1f8a7a",
  "minor-prophets": "#2a8bb5",
  gospels: "#2f5fb3",
  acts: "#5b4fc4",
  paul: "#8e46b0",
  "general-letters": "#c2428a",
  apocalypse: "#8c1c3d",
} as const;
export type GenreColorId = keyof typeof genrePalette;

const toRgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb: number[]) =>
  "#" + rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("");

/** Blend `b` into `a` by `pct` (0..1), per channel, like CSS color-mix in sRGB. */
export function mix(a: string, b: string, pct: number): string {
  const [x, y] = [toRgb(a), toRgb(b)];
  return toHex(x.map((c, i) => c + (y[i] - c) * pct));
}

export interface GenreColors {
  /** Strip, dot and other non-text marks. */
  accent: string;
  /** Soft card background. */
  tint: string;
  /** Genre-coloured text. */
  ink: string;
}

export function genreColors(
  theme: ThemeName
): Record<GenreColorId, GenreColors> {
  const t = themes[theme];
  const dark = theme === "dark";
  return Object.fromEntries(
    (Object.keys(genrePalette) as GenreColorId[]).map((id) => {
      const base = genrePalette[id];
      const accent = dark ? mix(base, "#ffffff", 0.3) : base;
      return [
        id,
        {
          accent,
          tint: mix(t.surface, accent, 0.1),
          ink: dark ? mix(accent, "#ffffff", 0.35) : mix(base, "#000000", 0.4),
        },
      ];
    })
  ) as Record<GenreColorId, GenreColors>;
}

const genreVars = (theme: ThemeName) =>
  Object.fromEntries(
    Object.entries(genreColors(theme)).flatMap(([id, c]) => [
      [`g-${id}`, c.accent],
      [`g-${id}-tint`, c.tint],
      [`g-${id}-ink`, c.ink],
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
    `.veni{${vars({ ...themes.light, ...genreVars("light") })}--v-measure:${
      layout.measure
    };--v-radius-sm:${layout.radius.sm};--v-radius-md:${
      layout.radius.md
    };--v-radius-lg:${layout.radius.lg};--v-tab-h:${
      layout.tabBarHeight
    };--v-rail:${layout.railWidth};--v-rail-wide:${
      layout.railWidthWide
    };--v-read-size:${readerSizes.M}px;}`,
    `.veni[data-theme="light"]{${vars({
      ...themes.light,
      ...genreVars("light"),
    })}}`,
    `.veni[data-theme="sepia"]{${vars({
      ...themes.sepia,
      ...genreVars("sepia"),
    })}}`,
    `.veni[data-theme="dark"]{${vars({
      ...themes.dark,
      ...genreVars("dark"),
    })}}`,
    `@media (prefers-color-scheme: dark){.veni[data-theme="auto"]{${vars({
      ...themes.dark,
      ...genreVars("dark"),
    })}}}`,
    sizes,
  ].join("\n");
}
