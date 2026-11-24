/** Tree on a hill. Drawn on a 48x48 grid, centred in the medallion. */
export function Wisdom() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path
        className="lit-base lit-soft"
        d="M9 37c3.5-7 9-10.5 15-10.5S35.500 30 39 37z"
      />
      <rect
        className="lit-ink"
        x="22.400"
        y="20"
        width="3.200"
        height="12.500"
        rx="1"
      />
      <path
        className="lit-ink"
        d="M24 27l-4.200-3.600M24 25l4.600-3.800"
        fill="none"
        strokeWidth="1.600"
        style={{ stroke: "var(--i-ink)" }}
      />
      <circle className="lit-base" cx="24" cy="14.500" r="6.400" />
      <circle className="lit-base" cx="17.800" cy="19" r="4.800" />
      <circle className="lit-base" cx="30.200" cy="19" r="4.800" />
      <circle cx="21.800" cy="13.200" r="1.500" fill="#fff" opacity=".45" />
    </g>
  );
}
