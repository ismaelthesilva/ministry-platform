import { describe, expect, it } from "vitest";
import { afterSignIn } from "./redirect";

describe("afterSignIn", () => {
  it("returns to a Veni page", () => {
    expect(afterSignIn("/bible/me")).toBe("/bible/me");
    expect(afterSignIn("/bible/en/john/3")).toBe("/bible/en/john/3");
  });

  it.each([
    "https://evil.example/bible",
    "//evil.example",
    "/\\evil.example",
    "/bible/../admin",
    "/bibles",
    "javascript:alert(1)",
    "",
    null,
  ])("ignores %s", (value) => {
    expect(afterSignIn(value)).toBe("/dashboard");
  });
});
