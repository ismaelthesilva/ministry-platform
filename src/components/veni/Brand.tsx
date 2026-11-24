import Image from "next/image";

/** VBT lockup. Two files so the wordmark keeps contrast on every theme. */
export function BrandLogo({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <span className={`veni-logo ${className}`}>
      <Image
        className="veni-logo-light"
        src="/assets/vbt-logo-light.png"
        alt="Veni Bible Translation"
        width={714}
        height={628}
        priority={priority}
      />
      <Image
        className="veni-logo-dark"
        src="/assets/vbt-logo-dark.png"
        alt=""
        aria-hidden
        width={714}
        height={628}
        priority={priority}
      />
    </span>
  );
}

/** Round seal, used small (navigation rail). */
export function BrandSeal({ size = 40 }: { size?: number }) {
  return (
    <Image
      className="veni-seal"
      src="/assets/vbt-seal.png"
      alt=""
      aria-hidden
      width={size}
      height={size}
    />
  );
}
