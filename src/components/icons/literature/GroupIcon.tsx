import type { CSSProperties } from "react";
import type { LiteratureGroup } from "@/features/bible";
import { Apocalyptic } from "./Apocalyptic";
import { Epistles } from "./Epistles";
import { Historical } from "./Historical";
import { Law } from "./Law";
import { Poetic } from "./Poetic";
import { Prophetic } from "./Prophetic";
import { Wisdom } from "./Wisdom";

const GLYPHS: Record<LiteratureGroup, () => React.JSX.Element> = {
  wisdom: Wisdom,
  historical: Historical,
  law: Law,
  poetic: Poetic,
  epistles: Epistles,
  prophetic: Prophetic,
  apocalyptic: Apocalyptic,
};

/**
 * Circular medallion with a gold ring and the group's glyph. Decorative: the
 * group name always appears as text beside it. Colours follow the theme through
 * CSS variables, so it needs no per-theme assets.
 */
export function GroupIcon({
  group,
  size = 48,
  className = "",
}: {
  group: LiteratureGroup;
  size?: number;
  className?: string;
}) {
  const Glyph = GLYPHS[group];
  const style = {
    "--i-base": `var(--v-l-${group})`,
    "--i-ink": `var(--v-l-${group}-ink)`,
    "--i-paper": "var(--v-surface)",
  } as CSSProperties;
  return (
    <svg
      className={`lit-medallion ${className}`}
      viewBox="0 0 48 48"
      width={size}
      height={size}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="24" cy="24" r="22.500" className="lit-disc" />
      <circle cx="24" cy="24" r="19.800" className="lit-ring-inner" />
      <Glyph />
    </svg>
  );
}
