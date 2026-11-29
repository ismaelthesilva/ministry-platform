import type { LiteratureGroup } from "@/features/bible";
import { GroupIcon } from "@/components/icons/literature/GroupIcon";
import { groupVars } from "./GroupChip";

/**
 * Ribbon header for one literature type, with the "how to read" card under it.
 * White text sits on the darkened ribbon colour, so it keeps AA contrast.
 */
export function GroupBanner({
  group,
  id,
  name,
  purpose,
  examplesLabel,
  examples,
  howToReadLabel,
  howToRead,
  count,
}: {
  group: LiteratureGroup;
  id: string;
  name: string;
  purpose: string;
  examplesLabel: string;
  examples: string[];
  howToReadLabel: string;
  howToRead: string;
  count: string;
}) {
  return (
    <header className="lit-banner" style={groupVars(group)}>
      <div className="lit-ribbon">
        <GroupIcon group={group} size={64} className="lit-ribbon-icon" />
        <div className="lit-ribbon-text">
          <h3 id={id}>{name}</h3>
          <p>{purpose}</p>
          <p className="lit-ribbon-examples">
            <span>{examplesLabel}:</span> {examples.join(" · ")}
          </p>
        </div>
        <span className="lit-ribbon-count">{count}</span>
      </div>
      <aside className="lit-intro">
        <strong>{howToReadLabel}</strong>
        <p>{howToRead}</p>
      </aside>
    </header>
  );
}
