import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import {
  parseSessionNumber,
  sessionOf,
  sessionsByPart,
  studyPlanSchema,
  STUDY_SESSION_COUNT,
} from "./study-plan";

const raw = JSON.parse(
  fs.readFileSync(
    path.resolve("content/plans/revelation-bible-study.en.json"),
    "utf8"
  )
);

describe("revelation-bible-study.en.json", () => {
  const plan = studyPlanSchema.parse(raw);

  it("has 42 sessions numbered 1..42 without gaps", () => {
    expect(plan.sessions).toHaveLength(STUDY_SESSION_COUNT);
    plan.sessions.forEach((s, i) => expect(s.number).toBe(i + 1));
  });

  it("gives every session blocks and passage ranges within Revelation 1-22", () => {
    for (const s of plan.sessions) {
      expect(s.blocks.length).toBeGreaterThan(0);
      expect(s.passage.ranges.length).toBeGreaterThan(0);
      for (const r of s.passage.ranges) {
        expect(r.chapter).toBeGreaterThanOrEqual(1);
        expect(r.chapter).toBeLessThanOrEqual(22);
      }
    }
  });

  it("only references parts that exist", () => {
    const parts = new Set(plan.parts.map((p) => p.number));
    for (const s of plan.sessions) expect(parts.has(s.part)).toBe(true);
  });

  it("rejects a malformed plan", () => {
    expect(() => studyPlanSchema.parse({ ...raw, sessions: [{}] })).toThrow();
  });

  it("loads a session by number and groups sessions by part", () => {
    expect(sessionOf(plan, 1)?.title).toBe("The End of Fear");
    expect(sessionOf(plan, 43)).toBeNull();
    const groups = sessionsByPart(plan);
    expect(groups).toHaveLength(7);
    expect(groups.flatMap((g) => g.sessions)).toHaveLength(42);
  });

  it("keeps the passage of a multi-part reference", () => {
    expect(sessionOf(plan, 38)?.passage.ranges).toEqual([
      { chapter: 19, from: 11, to: 21 },
      { chapter: 8, from: 1, to: 1 },
    ]);
  });
});

describe("parseSessionNumber", () => {
  it("accepts 1..42", () => {
    expect(parseSessionNumber("1")).toBe(1);
    expect(parseSessionNumber("42")).toBe(42);
  });

  it("rejects everything else, so the page answers 404", () => {
    for (const bad of [
      "0",
      "43",
      "NaN",
      "-1",
      "1.5",
      "abc",
      "",
      "007x",
      "1e1",
    ]) {
      expect(parseSessionNumber(bad)).toBeNull();
    }
  });
});
