import { describe, expect, it } from "vitest";
import { applyOp, applyOps, syncPlan, uploadOps, type LibraryOp } from "./ops";
import { syncRequestSchema } from "./schemas";
import {
  emptyLibrary,
  HISTORY_LIMIT,
  normalizePlanSlug,
  type PersonalNote,
} from "./types";

const range = { book: "JHN", chapter: 3, verseStart: 16, verseEnd: 16 };
const note = (text: string, day: number): PersonalNote => ({
  ...range,
  text,
  updatedAt: `2026-03-0${day}T10:00:00.000Z`,
});

describe("library operations", () => {
  it("adds a bookmark once, so a re-sent change is harmless", () => {
    const op = {
      type: "bookmark.add" as const,
      bookmark: { ...range, lang: "en" as const },
    };
    expect(applyOps(emptyLibrary(), [op, op]).bookmarks).toHaveLength(1);
  });

  it("recolours and removes a highlight", () => {
    const set = (color: "yellow" | "blue" | null) => ({
      type: "highlight.set" as const,
      book: "JHN",
      chapter: 3,
      verse: 16,
      color,
    });
    const blue = applyOps(emptyLibrary(), [set("yellow"), set("blue")]);
    expect(blue.highlights.map((h) => h.color)).toEqual(["blue"]);
    expect(applyOp(blue, set(null)).highlights).toEqual([]);
  });

  it("keeps the newest edit of a note, in either order", () => {
    const lib = applyOps(emptyLibrary(), [
      { type: "note.set", note: note("new", 2) },
      { type: "note.set", note: note("old", 1) },
    ]);
    expect(lib.notes.map((n) => n.text)).toEqual(["new"]);
  });

  it("keeps recent chapters newest first and capped", () => {
    const ops = Array.from({ length: HISTORY_LIMIT + 5 }, (_, i) => ({
      type: "history.visit" as const,
      entry: {
        lang: "en" as const,
        book: "PSA",
        chapter: i + 1,
        at: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
      },
    }));
    const { history } = applyOps(emptyLibrary(), ops);
    expect(history).toHaveLength(HISTORY_LIMIT);
    expect(history[0].chapter).toBe(HISTORY_LIMIT + 5);
  });

  it("never lets guest data replace the account's plan", () => {
    const account = { ...emptyLibrary(), plan: "revelation-study" as const };
    const guest = { ...emptyLibrary(), plan: "bible-in-a-year" as const };
    expect(applyOps(account, uploadOps(guest)).plan).toBe("revelation-study");
    expect(applyOps(emptyLibrary(), uploadOps(guest)).plan).toBe(
      "bible-in-a-year"
    );
  });
});

describe("syncPlan", () => {
  it("uploads guest data only into an unowned device copy", () => {
    expect(syncPlan(null, null)).toBe("guest");
    expect(syncPlan("a", null)).toBe("guest");
    expect(syncPlan(null, "a")).toBe("upload");
    expect(syncPlan("a", "a")).toBe("resume");
    expect(syncPlan("a", "b")).toBe("replace");
  });
});

describe("sync request", () => {
  const valid = (op: unknown) =>
    syncRequestSchema.safeParse({ ops: [op] }).success;

  it("accepts removing a highlight", () => {
    expect(
      valid({
        type: "highlight.set",
        book: "JHN",
        chapter: 3,
        verse: 16,
        color: null,
      })
    ).toBe(true);
  });

  it.each([
    [
      "an unknown book",
      { type: "note.remove", range: { ...range, book: "X" } },
    ],
    [
      "a backwards range",
      { type: "note.remove", range: { ...range, verseEnd: 1 } },
    ],
    ["an empty note", { type: "note.set", note: note("   ", 1) }],
    [
      "a highlight without a colour",
      { type: "highlight.set", book: "JHN", chapter: 3, verse: 16 },
    ],
    ["an unknown change", { type: "account.delete" }],
  ])("rejects %s", (_name, op) => {
    expect(valid(op)).toBe(false);
  });
});

describe("plans", () => {
  it("maps stored slugs to the current ones", () => {
    expect(normalizePlanSlug("bible")).toBe("bible-in-a-year");
    expect(normalizePlanSlug("bible-in-a-year")).toBe("bible-in-a-year");
    expect(normalizePlanSlug("revelation-study")).toBe("revelation-study");
    expect(normalizePlanSlug("prophetic")).toBeNull();
    expect(normalizePlanSlug("classic")).toBeNull();
    expect(normalizePlanSlug("nope")).toBeNull();
    expect(normalizePlanSlug(undefined)).toBeNull();
  });

  it("marks a study session done and undone, without duplicates", () => {
    const at = "2026-12-01T10:00:00.000Z";
    const add: LibraryOp = {
      type: "progress.add",
      progress: { plan: "revelation-study", day: 5, at },
    };
    const once = applyOps(emptyLibrary(), [add, add]);
    expect(once.progress).toHaveLength(1);
    const none = applyOps(once, [
      { type: "progress.remove", plan: "revelation-study", day: 5 },
    ]);
    expect(none.progress).toEqual([]);
  });
});
