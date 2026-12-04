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
    expect(afterSignIn(value)).toBe("/bible");
  });
});

describe("afterSignIn with the sign-up redirect", () => {
  it("keeps a query string so a search or link survives sign-up", () => {
    expect(afterSignIn("/bible/search?q=love")).toBe("/bible/search?q=love");
    expect(afterSignIn("/bible/en/john/3?v=16&x=1")).toBe(
      "/bible/en/john/3?v=16&x=1"
    );
  });

  it.each([
    "/bible?next=https://evil.example",
    "/bible?a=<script>",
    "/bible?a=b#frag",
    "/bible/../x?q=1",
    "/bible?q=..",
    "/login?callbackUrl=/bible",
  ])("still rejects %s", (value) => {
    expect(afterSignIn(value)).toBe("/bible");
  });
});
