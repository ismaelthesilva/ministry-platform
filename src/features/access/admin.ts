import type { Tier } from "./index";

export const PREMIUM_SOURCES = ["launch", "paid", "gift"] as const;
export type PremiumSource = (typeof PREMIUM_SOURCES)[number];

export type SetTierArgs = {
  email: string;
  tier: Tier;
  until: Date | null;
  source: PremiumSource | null;
};

/** Parses `--email x --tier premium --until 2027-12-31 --source gift`. */
export function parseSetTierArgs(
  argv: string[]
): { ok: true; value: SetTierArgs } | { ok: false; error: string } {
  const get = (name: string) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const email = get("email")?.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { ok: false, error: "--email must be a valid email address." };

  const tier = get("tier")?.toLowerCase();
  if (tier !== "free" && tier !== "premium")
    return { ok: false, error: '--tier must be "free" or "premium".' };

  let until: Date | null = null;
  const rawUntil = get("until");
  if (rawUntil !== undefined) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(rawUntil) ||
      Number.isNaN(Date.parse(rawUntil))
    )
      return { ok: false, error: "--until must be a date like 2027-12-31." };
    // Valid through the end of that day (UTC).
    until = new Date(`${rawUntil}T23:59:59.999Z`);
  }

  let source: PremiumSource | null = null;
  const rawSource = get("source");
  if (rawSource !== undefined) {
    if (!(PREMIUM_SOURCES as readonly string[]).includes(rawSource))
      return {
        ok: false,
        error: `--source must be one of: ${PREMIUM_SOURCES.join(", ")}.`,
      };
    source = rawSource as PremiumSource;
  }
  return { ok: true, value: { email, tier, until, source } };
}
