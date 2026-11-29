/** Glowing stairway rising into clouds and light. */
export function Apocalyptic() {
  return (
    <g
      strokeLinecap="round"
      strokeLinejoin="round"
      transform="translate(3.400 4.200) scale(.86)"
    >
      <g fill="none" strokeWidth="1.800" style={{ stroke: "var(--i-base)" }}>
        <path d="M33 5.500v3.200M33 20.300v3.200M23.500 14.500h3.200M39.300 14.500h3.200M26.300 7.800l2.300 2.300M37.400 18.900l2.300 2.300M39.700 7.800l-2.300 2.300M28.600 18.900l-2.300 2.300" />
      </g>
      <circle className="lit-base" cx="33" cy="14.500" r="4.800" />
      <path className="lit-ink" d="M9.500 37v-4.500h7v-5h7v-5h7v-5h7V37z" />
      <path
        className="lit-paper"
        d="M6.500 39a4.500 4.500 0 0 1 4.500-4.500h5a5 5 0 0 1 9.500-1.500 4.200 4.200 0 0 1 6.500 1.500h2.500a4.500 4.500 0 0 1 0 9H11a4.500 4.500 0 0 1-4.500-4.500z"
        style={{ stroke: "var(--i-base)", strokeWidth: 1.4 }}
      />
    </g>
  );
}
