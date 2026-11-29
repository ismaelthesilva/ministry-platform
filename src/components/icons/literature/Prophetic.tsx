/** Trumpet with a flared bell and sound lines. */
export function Prophetic() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M10 31.500 26 23.500"
        fill="none"
        strokeWidth="3.600"
        style={{ stroke: "var(--i-ink)" }}
      />
      <circle className="lit-ink" cx="9.500" cy="31.700" r="3" />
      <path
        className="lit-base"
        d="M25 20.500Q29.500 18 32.500 10.500L40.500 24.500Q31.500 25.500 26.800 25.500Z"
      />
      <path
        d="M31 11.500 39 24.200"
        fill="none"
        strokeWidth="1.800"
        style={{ stroke: "var(--i-ink)" }}
      />
      <path
        d="M17 28.200l1.800 3.400M22.300 25.500l1.800 3.400"
        fill="none"
        strokeWidth="2.200"
        style={{ stroke: "var(--i-paper)" }}
      />
      <g fill="none" strokeWidth="1.800" style={{ stroke: "var(--i-base)" }}>
        <path d="M37 8.500l2.400-2.800M41.500 12.500l3.200-1.400" />
      </g>
    </g>
  );
}
