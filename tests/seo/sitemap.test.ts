import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { HOME_URL, SITE_ORIGIN } from "@/data/site";

describe("SEO Sitemap Configuration", () => {
  it("lists all published canonical pages with no synthetic modification time", () => {
    expect(sitemap()).toEqual([HOME_URL, `${SITE_ORIGIN}/projects`, `${SITE_ORIGIN}/labs`, `${SITE_ORIGIN}/journey`].map((url) => ({ url })));
  });

  it("uses the exact production origin and HTTPS", () => {
    for (const entry of sitemap()) {
      const url = new URL(entry.url);
      expect(url.origin).toBe(SITE_ORIGIN);
      expect(url.protocol).toBe("https:");
      expect(url.hash).toBe("");
    }
  });
});
