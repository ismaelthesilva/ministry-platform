/** Scroll with a quill. */
export function Epistles() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path
        className="lit-paper"
        d="M12 13.500h18a2 2 0 0 1 2 2V34a3 3 0 0 0 3 3H17a3 3 0 0 1-3-3V15.500"
        strokeWidth="2"
        style={{ stroke: "var(--i-ink)" }}
      />
      <path
        className="lit-paper"
        d="M14 15.500a2 2 0 1 0-2-2"
        strokeWidth="2"
        fill="none"
        style={{ stroke: "var(--i-ink)" }}
      />
      <path
        d="M18 19.500h10M18 23.500h10M18 27.500h6"
        fill="none"
        strokeWidth="1.700"
        style={{ stroke: "var(--i-base)" }}
      />
      <path
        className="lit-base"
        d="M39.500 8.500c-8 1.200-13 6.500-15 14.500l3 1.500c6-2.500 10.500-8 12-16z"
      />
      <path
        d="M26.500 24.500l-4.500 6.500"
        fill="none"
        strokeWidth="2"
        style={{ stroke: "var(--i-ink)" }}
      />
    </g>
  );
}
