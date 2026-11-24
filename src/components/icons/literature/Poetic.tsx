/** Lyre: curved frame, crossbar and strings. */
export function Poetic() {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M14.500 12c-2.500 9.500 0 19.500 9.500 25 9.500-5.500 12-15.500 9.500-25"
        strokeWidth="2.800"
        style={{ stroke: "var(--i-ink)" }}
      />
      <path
        d="M12.500 13h23"
        strokeWidth="3"
        style={{ stroke: "var(--i-ink)" }}
      />
      <path
        d="M19 14v17M23 14v21M27 14v21M31 14v17"
        strokeWidth="1.500"
        style={{ stroke: "var(--i-base)" }}
      />
      <circle
        className="lit-base"
        cx="12.500"
        cy="13"
        r="2.200"
        stroke="none"
      />
      <circle
        className="lit-base"
        cx="35.500"
        cy="13"
        r="2.200"
        stroke="none"
      />
      <path
        d="M20.500 37.500h7"
        strokeWidth="2.800"
        style={{ stroke: "var(--i-ink)" }}
      />
    </g>
  );
}
