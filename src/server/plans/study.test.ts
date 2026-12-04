import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUnique, sessionUserId } = vi.hoisted(() => ({
  findUnique: vi.fn(),
  sessionUserId: vi.fn(),
}));
vi.mock("@/lib/prisma", () => ({ default: { user: { findUnique } } }));
vi.mock("@/server/user/http", () => ({ sessionUserId }));

import { getStudyPlanOutline, getStudySessionContent } from "./study";
import { commentaryAccess } from "@/server/access";
import { GET as getSession } from "@/app/api/v1/plans/[slug]/sessions/[n]/route";
import { GET as getPlanRoute } from "@/app/api/v1/plans/[slug]/route";
import { studyPlanSchema, teaserOf } from "@/features/plans/study-plan";
import raw from "../../../content/plans/revelation-bible-study.en.json";

const full = studyPlanSchema.parse(raw);
const firstBlockText = full.sessions[0].blocks.find(
  (b) => b.type === "paragraph"
)!.text;
const laterText = full.sessions[0].blocks.filter(
  (b) => b.type === "paragraph"
)[1]?.text;

const freeUser = { tier: "FREE", premiumUntil: null };
const call = (n: string) =>
  getSession(new Request("http://x"), {
    params: Promise.resolve({ slug: "revelation-study", n }),
  });

beforeEach(() => {
  vi.unstubAllEnvs();
  findUnique.mockReset();
  sessionUserId.mockReset();
});

describe("the commentary gate (launch access off)", () => {
  it("gives a free member the outline and no commentary from the page loader", async () => {
    vi.stubEnv("PREMIUM_FREE_UNTIL", "");
    findUnique.mockResolvedValue(freeUser);
    const access = await commentaryAccess("u1");
    expect(access).toBe("locked");
    const content = getStudySessionContent(1, access)!;
    expect(content.access).toBe("locked");
    expect("blocks" in content).toBe(false);
    expect("notes" in content).toBe(false);
    // Only the first paragraph, as a teaser.
    const json = JSON.stringify(content);
    expect("teaser" in content && content.teaser).toBe(firstBlockText);
    if (laterText) expect(json).not.toContain(laterText.slice(0, 20));
    expect(content.session.title).toBe(full.sessions[0].title);
  });

  it("gives the same from the API", async () => {
    vi.stubEnv("PREMIUM_FREE_UNTIL", "");
    sessionUserId.mockResolvedValue("u1");
    findUnique.mockResolvedValue(freeUser);
    const body = await (await call("1")).json();
    expect(body.access).toBe("locked");
    expect(body.blocks).toBeUndefined();
    expect(body.notes).toBeUndefined();
    if (laterText)
      expect(JSON.stringify(body)).not.toContain(laterText.slice(0, 20));
  });

  it("never leaks commentary through the plan endpoint or the outline", async () => {
    const res = await getPlanRoute(new Request("http://x"), {
      params: Promise.resolve({ slug: "revelation-study" }),
    });
    const text = JSON.stringify(await res.json());
    const outline = JSON.stringify(getStudyPlanOutline());
    for (const t of [text, outline]) {
      expect(t).not.toContain(firstBlockText.slice(0, 20));
      expect(t).not.toContain('"blocks"');
      expect(t).not.toContain('"notes"');
    }
  });

  it("treats a signed-out request as locked", async () => {
    vi.stubEnv("PREMIUM_FREE_UNTIL", "forever");
    sessionUserId.mockResolvedValue(null);
    const body = await (await call("1")).json();
    expect(body.access).toBe("locked");
    expect(body.blocks).toBeUndefined();
  });
});

describe("unlocked access", () => {
  it("returns the commentary during launch access", async () => {
    vi.stubEnv("PREMIUM_FREE_UNTIL", "forever");
    sessionUserId.mockResolvedValue("u1");
    findUnique.mockResolvedValue(freeUser);
    const body = await (await call("1")).json();
    expect(body.access).toBe("unlocked-launch");
    expect(body.blocks.length).toBe(full.sessions[0].blocks.length);
  });

  it("returns the commentary to a Premium member with launch access off", async () => {
    vi.stubEnv("PREMIUM_FREE_UNTIL", "");
    sessionUserId.mockResolvedValue("u1");
    findUnique.mockResolvedValue({ tier: "PREMIUM", premiumUntil: null });
    const body = await (await call("2")).json();
    expect(body.access).toBe("unlocked-premium");
    expect(body.blocks).toBeDefined();
  });

  it("answers 404 for an unknown session", async () => {
    expect((await call("99")).status).toBe(404);
    expect((await call("abc")).status).toBe(404);
  });
});

describe("teaserOf", () => {
  it("is the first paragraph only", () => {
    const s = {
      blocks: [
        { type: "heading" as const, text: "H" },
        { type: "paragraph" as const, text: "One." },
        { type: "paragraph" as const, text: "Two." },
      ],
    };
    expect(teaserOf(s)).toBe("One.");
    expect(teaserOf({ blocks: [{ type: "heading", text: "H" }] })).toBeNull();
  });
});
