import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { parseReadings } from "./readings";
import { lastSevenDays, planDay, planMonth, streak } from "./calendar";

const refs = (text: string) =>
  parseReadings(text).map((p) => p.ref && `${p.ref.book} ${p.ref.chapter}`);

describe("parseReadings", () => {
  it("reads a chapter range from its first chapter", () => {
    expect(refs("Genesis 1-3")).toEqual(["GEN 1"]);
  });

  it("splits several passages", () => {
    expect(refs("Psalms 7-8; Genesis 1")).toEqual(["PSA 7", "GEN 1"]);
    expect(refs("2 John / 3 John / Jude")).toEqual(["2JN 1", "3JN 1", "JUD 1"]);
  });

  it("understands the spellings used in the plan data", () => {
    expect(refs("II Crôn. 6-9")).toEqual(["2CH 6"]);
    expect(refs("I Sam. 13-14")).toEqual(["1SA 13"]);
    expect(refs("Deut. 14:22-29")).toEqual(["DEU 14"]);
    expect(refs("Psalms 46; Apocal. 21-22")).toEqual(["PSA 46", "REV 21"]);
    expect(refs("Psalms 13 and 16")).toEqual(["PSA 13"]);
    expect(refs("2 Chronicles (End)")).toEqual(["2CH 1"]);
  });

  it("leaves text that isn't a passage unlinked", () => {
    expect(refs("Rest day")).toEqual([null]);
    expect(refs("Genesis 99")).toEqual([null]);
    expect(parseReadings("")).toEqual([]);
  });

  it.each(["en-bible.csv", "en-prophetic.csv", "en-classic.csv"])(
    "links every passage in %s",
    (file) => {
      const [, ...rows] = fs
        .readFileSync(path.resolve("scripts", file), "utf8")
        .split("\n")
        .filter((l) => l.trim());
      const unlinked = rows.flatMap((row) =>
        parseReadings(row.split(",")[1]?.trim() ?? "")
          .filter((p) => !p.ref)
          .map((p) => p.label)
      );
      // A mistake in the plan data itself: 2 Kings has 25 chapters.
      expect(unlinked.filter((l) => l !== "2 Kings 33-36")).toEqual([]);
    }
  );
});

describe("calendar", () => {
  it("numbers days without 29 February", () => {
    expect(planDay(new Date(2026, 0, 1))).toBe(1);
    expect(planDay(new Date(2028, 1, 29))).toBe(59);
    expect(planDay(new Date(2028, 2, 1))).toBe(60);
    expect(planDay(new Date(2026, 11, 31))).toBe(365);
    expect([planMonth(1), planMonth(59), planMonth(60)]).toEqual([0, 1, 2]);
  });

  const at = (day: number) => new Date(2026, 2, day, 9).toISOString();
  const today = new Date(2026, 2, 10, 20);

  it("keeps a streak alive until a whole day is missed", () => {
    expect(streak([at(8), at(9)], today)).toBe(2);
    expect(streak([at(8), at(9), at(10), at(10)], today)).toBe(3);
    expect(streak([at(7), at(8)], today)).toBe(0);
  });

  it("marks the last seven days, oldest first", () => {
    const week = lastSevenDays([at(4), at(10), at(3)], today);
    expect(week.map((d) => d.done)).toEqual([
      true,
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
  });
});
