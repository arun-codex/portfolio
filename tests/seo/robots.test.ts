import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import { SITEMAP_URL } from "@/data/site";

describe("SEO Robots Configuration", () => {
  it("allows public pages and excludes API crawling", () => {
    expect(robots().rules).toEqual([
      { userAgent: "*", allow: "/", disallow: ["/api/"] },
    ]);
  });

  it("points to the canonical HTTPS sitemap", () => {
    expect(robots().sitemap).toBe(SITEMAP_URL);
  });

  it("omits the unsupported Host directive", () => {
    expect(robots().host).toBeUndefined();
  });
});
