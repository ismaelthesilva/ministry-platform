import type { CSSProperties } from "react";
import type { LiteratureGroup } from "@/features/bible";
import { GroupIcon } from "@/components/icons/literature/GroupIcon";

export function groupVars(group: LiteratureGroup): CSSProperties {
  return {
    "--g": `var(--v-l-${group})`,
    "--gt": `var(--v-l-${group}-tint)`,
    "--gi": `var(--v-l-${group}-ink)`,
    "--gr": `var(--v-l-${group}-ribbon)`,
  } as CSSProperties;
}

/** Filter chip: medallion, name, coloured dot and a book count. */
export function GroupChip({
  group,
  name,
  purpose,
  count,
  pressed,
  onToggle,
}: {
  group: LiteratureGroup;
  name: string;
  purpose: string;
  count: number;
  pressed: boolean;
  onToggle: () => void;
}) {
  const tipId = `lit-tip-${group}`;
  return (
    <div className="lit-chip-wrap" style={groupVars(group)}>
      <button
        type="button"
        className="lit-chip"
        aria-pressed={pressed}
        aria-describedby={tipId}
        onClick={onToggle}
      >
        <GroupIcon group={group} size={30} />
        <span className="lit-dot" aria-hidden />
        <span className="lit-chip-name">{name}</span>
        <span className="lit-chip-count">{count}</span>
      </button>
      <span role="tooltip" id={tipId} className="lit-tip">
        {purpose}
      </span>
    </div>
  );
}
