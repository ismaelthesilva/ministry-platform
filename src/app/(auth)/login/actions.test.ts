import { describe, expect, it, vi } from "vitest";

const { create, findUnique, signIn } = vi.hoisted(() => ({
  create: vi.fn(),
  findUnique: vi.fn(),
  signIn: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ default: { user: { create, findUnique } } }));
vi.mock("@/auth", () => ({ signIn }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "9.9.9.9" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT:${to}`);
  },
}));

import { registerAccount } from "./actions";
import { account } from "@/components/veni/strings";

const form = (extra: Record<string, string> = {}) => {
  const f = new FormData();
  f.set("name", "Ann");
  f.set("email", "ann@example.com");
  f.set("password", "longenough1");
  for (const [k, v] of Object.entries(extra)) f.set(k, v);
  return f;
};

describe("registerAccount age and terms", () => {
  it("rejects a sign-up without the 13+ / guardian / terms checkbox", async () => {
    const r = await registerAccount(undefined, form());
    expect(r).toEqual({ error: account.ageTermsError });
    expect(account.ageTermsError).toContain("13");
    expect(create).not.toHaveBeenCalled();
  });

  it("stores the acceptance when the box is ticked", async () => {
    findUnique.mockResolvedValue(null);
    await expect(
      registerAccount(undefined, form({ terms: "on" }))
    ).rejects.toThrow("REDIRECT:/bible?welcome=1");
    const data = create.mock.calls[0][0].data;
    expect(data.termsAcceptedAt).toBeInstanceOf(Date);
    expect(data.ageConfirmedAt).toBeInstanceOf(Date);
    expect(data.consentVersion).toBe("2026-12-04");
  });

  it("uses the new wording", () => {
    expect(account.ageTermsLabel).toBe(
      "I am 13 or older, or I am a parent or guardian creating this account, and I accept the Terms and Privacy Policy"
    );
  });
});
