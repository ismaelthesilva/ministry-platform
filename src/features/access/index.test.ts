import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  accessState,
  canAccess,
  launchAccessActive,
  notesLine,
  resetLaunchWarning,
  type AccessUser,
} from "./index";
import { parseSetTierArgs } from "./admin";

const now = new Date("2026-12-04T12:00:00Z");
const free: AccessUser = { tier: "free", premiumUntil: null };
const premium: AccessUser = { tier: "premium", premiumUntil: null };
const expired: AccessUser = {
  tier: "free",
  premiumUntil: new Date("2026-01-01"),
};
const gifted: AccessUser = {
  tier: "free",
  premiumUntil: new Date("2027-01-01"),
};

describe("launchAccessActive", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    resetLaunchWarning();
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => warn.mockRestore());

  it("is off when unset or empty", () => {
    expect(launchAccessActive(now, undefined)).toBe(false);
    expect(launchAccessActive(now, "")).toBe(false);
    expect(warn).not.toHaveBeenCalled();
  });
  it("is always on for forever", () => {
    expect(launchAccessActive(now, "forever")).toBe(true);
    expect(launchAccessActive(new Date("2999-01-01"), " Forever ")).toBe(true);
  });
  it("is on until the given instant", () => {
    expect(launchAccessActive(now, "2027-01-01")).toBe(true);
    expect(launchAccessActive(now, "2026-12-04T12:00:01Z")).toBe(true);
    expect(launchAccessActive(now, "2026-12-04T12:00:00Z")).toBe(false);
    expect(launchAccessActive(now, "2026-01-01")).toBe(false);
  });
  it("treats invalid values as off and warns once", () => {
    expect(launchAccessActive(now, "soon")).toBe(false);
    expect(launchAccessActive(now, "2026-13-45")).toBe(false);
    expect(launchAccessActive(now, "tomorrow")).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("accessState / canAccess", () => {
  it("locks signed-out visitors, even during launch", () => {
    expect(accessState(null, "commentary", now, "forever")).toBe("locked");
    expect(canAccess(null, "commentary", now, "forever")).toBe(false);
  });
  it("unlocks everyone signed in during launch", () => {
    expect(accessState(free, "commentary", now, "forever")).toBe(
      "unlocked-launch"
    );
    expect(accessState(expired, "commentary", now, "2027-01-01")).toBe(
      "unlocked-launch"
    );
  });
  it("locks free members when launch access is off", () => {
    expect(accessState(free, "commentary", now)).toBe("locked");
    expect(accessState(free, "commentary", now, "2026-01-01")).toBe("locked");
    expect(accessState(expired, "commentary", now)).toBe("locked");
  });
  it("unlocks Premium members and unexpired grants, without the launch badge", () => {
    for (const freeUntil of [undefined, "forever"]) {
      expect(accessState(premium, "commentary", now, freeUntil)).toBe(
        "unlocked-premium"
      );
      expect(accessState(gifted, "commentary", now, freeUntil)).toBe(
        "unlocked-premium"
      );
    }
  });
});

describe("notesLine", () => {
  it("says launch, premium or nothing", () => {
    expect(notesLine(free, now, "forever")).toBe("launch");
    expect(notesLine(free, now)).toBe("premium");
    expect(notesLine(premium, now, "forever")).toBe("none");
    expect(notesLine(premium, now)).toBe("none");
  });
});

describe("parseSetTierArgs", () => {
  const ok = (a: string[]) => parseSetTierArgs(a);
  it("parses a full command", () => {
    const r = ok([
      "--email",
      "A@B.co",
      "--tier",
      "premium",
      "--until",
      "2027-12-31",
      "--source",
      "gift",
    ]);
    expect(r).toEqual({
      ok: true,
      value: {
        email: "a@b.co",
        tier: "premium",
        until: new Date("2027-12-31T23:59:59.999Z"),
        source: "gift",
      },
    });
  });
  it("rejects bad input", () => {
    expect(ok(["--tier", "premium"]).ok).toBe(false);
    expect(ok(["--email", "a@b.co", "--tier", "gold"]).ok).toBe(false);
    expect(
      ok(["--email", "a@b.co", "--tier", "premium", "--until", "31/12/2027"]).ok
    ).toBe(false);
    expect(
      ok(["--email", "a@b.co", "--tier", "premium", "--source", "stripe"]).ok
    ).toBe(false);
  });
});
