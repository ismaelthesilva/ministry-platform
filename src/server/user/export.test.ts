import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const m = () => ({ findUnique: vi.fn(), findMany: vi.fn(), update: vi.fn() });
  return {
    user: m(),
    bookmark: m(),
    highlight: m(),
    personalNote: m(),
    readingHistory: m(),
    planProgress: m(),
  };
});
vi.mock("@/lib/prisma", () => ({ default: db }));

import { buildExport } from "./export";
import { saveProfile } from "@/server/profile/service";

beforeEach(() => {
  vi.clearAllMocks();
  for (const t of [
    "bookmark",
    "highlight",
    "personalNote",
    "readingHistory",
    "planProgress",
  ] as const)
    db[t].findMany.mockResolvedValue([]);
  db.user.findUnique.mockResolvedValue({ name: "Ann", selectedPlan: null });
});

describe("export", () => {
  it("only reads the caller's rows and never selects secrets", async () => {
    const out = await buildExport("me-1");
    expect(out?.profile).toBeDefined();
    for (const t of [
      "bookmark",
      "highlight",
      "personalNote",
      "readingHistory",
      "planProgress",
    ] as const) {
      expect(db[t].findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: "me-1" } })
      );
    }
    for (const call of db.user.findUnique.mock.calls) {
      expect(call[0].where).toEqual({ id: "me-1" });
      expect(call[0].select).not.toHaveProperty("passwordHash");
      expect(call[0].select).not.toHaveProperty("resetToken");
    }
  });
  it("returns null for a deleted account", async () => {
    db.user.findUnique.mockResolvedValue(null);
    expect(await buildExport("gone")).toBeNull();
  });
});

describe("saveProfile consent timestamps", () => {
  const input = { name: "Ann", marketingConsent: true } as never;
  const now = new Date("2026-12-04T12:00:00Z");
  it("stamps consent when it is granted", async () => {
    db.user.findUnique.mockResolvedValue({ marketingConsent: false });
    await saveProfile("u1", input, now);
    const data = db.user.update.mock.calls[0][0].data;
    expect(db.user.update.mock.calls[0][0].where).toEqual({ id: "u1" });
    expect(data).toMatchObject({
      marketingConsent: true,
      marketingConsentAt: now,
      consentVersion: "2026-12-04",
      profileUpdatedAt: now,
    });
  });
  it("stamps withdrawal", async () => {
    db.user.findUnique.mockResolvedValue({ marketingConsent: true });
    await saveProfile(
      "u1",
      { name: "Ann", marketingConsent: false } as never,
      now
    );
    expect(db.user.update.mock.calls[0][0].data).toMatchObject({
      marketingConsent: false,
      marketingConsentAt: now,
    });
  });
  it("does nothing for a missing account", async () => {
    db.user.findUnique.mockResolvedValue(null);
    expect(await saveProfile("gone", input, now)).toBe(false);
    expect(db.user.update).not.toHaveBeenCalled();
  });
});
