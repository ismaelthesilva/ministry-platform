import type { LibraryView } from "./types";

export function ViewToggle({
  view,
  onChange,
  labels,
  groupLabel,
}: {
  view: LibraryView;
  onChange: (v: LibraryView) => void;
  labels: Record<LibraryView, string>;
  groupLabel: string;
}) {
  return (
    <div className="lit-toggle" role="group" aria-label={groupLabel}>
      {(["canonical", "type"] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
        >
          {labels[v]}
        </button>
      ))}
    </div>
  );
}
