import { describe, expect, it } from "vitest";
import { afterSignIn } from "./redirect";
import { decideAccess } from "./route-access";

describe("decideAccess", () => {
  it("sends a signed-out visitor to sign-up and back", () => {
    const d = decideAccess("/bible/en/john/3", "?v=16", false);
    expect(d.type).toBe("redirect");
    if (d.type !== "redirect") return;
    const url = new URL(d.to, "https://x.test");
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("mode")).toBe("register");
    expect(url.searchParams.get("callbackUrl")).toBe("/bible/en/john/3?v=16");
    // ...and that callback is honoured after sign-in.
    expect(afterSignIn(url.searchParams.get("callbackUrl"))).toBe(
      "/bible/en/john/3?v=16"
    );
  });

  it("protects the Veni home and the member API", () => {
    expect(decideAccess("/bible", "", false).type).toBe("redirect");
    expect(decideAccess("/api/v1/me/library", "", false)).toEqual({
      type: "unauthorized",
    });
    expect(decideAccess("/api/v1/me/export", "", false).type).toBe(
      "unauthorized"
    );
  });

  it("lets members through", () => {
    expect(decideAccess("/bible/me", "", true)).toEqual({ type: "allow" });
    expect(decideAccess("/api/v1/me/library", "", true)).toEqual({
      type: "allow",
    });
  });

  it.each([
    "/",
    "/venibible",
    "/venibible/revelation/1",
    "/privacy",
    "/terms",
    "/about",
    "/contact",
    "/login",
    "/forgot-password",
    "/reset-password",
    "/sitemap.xml",
    "/bibles",
    "/api/v1/status",
    "/api/v1/mehr",
  ])("keeps %s public", (path) => {
    expect(decideAccess(path, "", false)).toEqual({ type: "allow" });
  });
});
