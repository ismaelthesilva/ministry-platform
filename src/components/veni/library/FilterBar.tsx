import type { LiteratureGroup } from "@/features/bible";
import { GroupChip } from "./GroupChip";

export interface FilterGroup {
  id: LiteratureGroup;
  name: string;
  purpose: string;
  count: number;
}

export function FilterBar({
  groups,
  selected,
  onToggle,
  onClear,
  label,
  clearLabel,
}: {
  groups: FilterGroup[];
  selected: LiteratureGroup[];
  onToggle: (g: LiteratureGroup) => void;
  onClear: () => void;
  label: string;
  clearLabel: string;
}) {
  return (
    <div className="lit-filter" role="group" aria-label={label}>
      <div className="lit-chips">
        {groups.map((g) => (
          <GroupChip
            key={g.id}
            group={g.id}
            name={g.name}
            purpose={g.purpose}
            count={g.count}
            pressed={selected.includes(g.id)}
            onToggle={() => onToggle(g.id)}
          />
        ))}
      </div>
      {selected.length > 0 && (
        <button type="button" className="lit-clear" onClick={onClear}>
          {clearLabel}
        </button>
      )}
    </div>
  );
}
