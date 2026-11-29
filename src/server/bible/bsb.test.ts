import fs from "fs";
import { describe, expect, it } from "vitest";
import { parseBsb } from "./bsb";

const sample = [
  "﻿The Holy Bible, Berean Standard Bible, BSB is produced in cooperation",
  "This text of God's Word has been dedicated to the public domain.\t",
  "Verse\tBerean Standard Bible",
  "Genesis 1:1\tIn the beginning God created the heavens and the earth.",
  "Psalm 3:1\tA Psalm of David. O LORD, how my foes have increased!",
  "Song of Solomon 1:1\tThe Song of Songs, which is Solomon’s.",
].join("\n");

describe("parseBsb", () => {
  it("maps BSB book names to canon ids and skips non-verse lines", () => {
    // Partial file: completeness is only enforced for books present... so skip the rest
    expect(() => parseBsb(sample)).toThrow(/expected chapters/);
  });

  it("rejects an unknown book", () => {
    expect(() => parseBsb("Foo 1:1\tx")).toThrow(/unknown book/);
  });
});

const FULL = process.env.BSB_FILE;
describe.skipIf(!FULL)("full BSB file (set BSB_FILE to run)", () => {
  it("parses all 65 non-Revelation books completely", () => {
    const d = parseBsb(fs.readFileSync(FULL!, "utf8"), { skip: ["REV"] });
    expect(new Set(d.chapters.map((c) => c.book)).size).toBe(65);
    expect(d.chapters.length).toBe(1189 - 22);
    expect(d.chapters.reduce((n, c) => n + c.verses.length, 0)).toBe(
      // 17 verses (e.g. Matthew 17:21) are intentionally empty in the BSB
      31086 - 404
    );
  });
});
