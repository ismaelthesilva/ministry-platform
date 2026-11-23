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
    `.veni{${vars(themes.light)}--v-measure:${layout.measure};--v-radius-sm:${
      layout.radius.sm
    };--v-radius-md:${layout.radius.md};--v-radius-lg:${
      layout.radius.lg
    };--v-tab-h:${layout.tabBarHeight};--v-rail:${
      layout.railWidth
    };--v-rail-wide:${layout.railWidthWide};--v-read-size:${readerSizes.M}px;}`,
    `.veni[data-theme="light"]{${vars(themes.light)}}`,
    `.veni[data-theme="sepia"]{${vars(themes.sepia)}}`,
    `.veni[data-theme="dark"]{${vars(themes.dark)}}`,
    `@media (prefers-color-scheme: dark){.veni[data-theme="auto"]{${vars(
      themes.dark
    )}}}`,
    sizes,
  ].join("\n");
}
