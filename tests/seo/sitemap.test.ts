import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { HOME_URL, SITE_ORIGIN } from "@/data/site";

describe("SEO Sitemap Configuration", () => {
  it("lists only the canonical homepage with no synthetic modification time", () => {
    expect(sitemap()).toEqual([{ url: HOME_URL }]);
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
