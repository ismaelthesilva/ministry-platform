import { describe, expect, it } from "vitest";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists only public pages (nothing under /bible or /api)", () => {
    const urls = sitemap().map((e) => new URL(e.url).pathname);
    expect(urls.length).toBeGreaterThan(0);
    for (const p of urls) {
      expect(p.startsWith("/bible")).toBe(false);
      expect(p.startsWith("/api")).toBe(false);
    }
    expect(urls).toContain("/venibible");
  });
});
