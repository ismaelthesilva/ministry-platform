import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";
import { transformVbtBook } from "./transform";

const load = (f: string) =>
  JSON.parse(fs.readFileSync(path.resolve("src/content/vbt", f), "utf8"));

describe("transformVbtBook", () => {
  it("converts the Portuguese Revelation (22 chapters, 404 verses)", () => {
    const d = transformVbtBook(load("revelation.json"), "pt");
    expect(d.version).toMatchObject({ code: "VBT-PT", language: "pt" });
    expect(d.chapters).toHaveLength(22);
    expect(d.chapters.reduce((n, c) => n + c.verses.length, 0)).toBe(404);
    expect(d.chapters.every((c) => c.book === "REV")).toBe(true);
  });

  it("converts the English Revelation", () => {
    const d = transformVbtBook(load("revelation.en.json"), "en");
    expect(d.version.code).toBe("VBT-EN");
    expect(d.chapters).toHaveLength(22);
    expect(d.version.license).toBeTruthy();
  });

  it("rejects an unknown book", () => {
    const raw = { ...load("revelation.json"), book: "XXX" };
    expect(() => transformVbtBook(raw, "pt")).toThrow(/Unknown book/);
  });

  it("rejects a wrong chapter count", () => {
    const raw = load("revelation.json");
    raw.chapters = raw.chapters.slice(0, 21);
    expect(() => transformVbtBook(raw, "pt")).toThrow(/expected 22 chapters/);
  });

  it("rejects duplicate verses", () => {
    const raw = load("revelation.json");
    raw.chapters[0].verses.push({ ...raw.chapters[0].verses[0] });
    expect(() => transformVbtBook(raw, "pt")).toThrow(/duplicate verse/);
  });

  it("rejects malformed content", () => {
    expect(() => transformVbtBook({ book: "REV" }, "pt")).toThrow();
  });
});
