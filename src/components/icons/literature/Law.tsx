/** Two stone tablets with lines of text. */
export function Law() {
  return (
    <g strokeLinecap="round">
      <path
        className="lit-base"
        d="M9.500 37.500V19.800a6.500 6.500 0 0 1 13 0v17.700z"
      />
      <path
        className="lit-ink"
        d="M25.500 37.500V19.800a6.500 6.500 0 0 1 13 0v17.700z"
      />
      <g
        fill="none"
        strokeWidth="1.800"
        style={{ stroke: "#fff", opacity: 0.9 }}
      >
        <path d="M13 21h5M13 25h5M13 29h5M13 33h5" />
        <path d="M29 21h5M29 25h5M29 29h5M29 33h5" />
      </g>
    </g>
  );
}
