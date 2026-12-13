import { describe, expect, it } from "vitest";
import { metadata } from "@/app/layout";
import sitemap from "@/app/sitemap";
import { personal } from "@/data/personal";
import { projects } from "@/data/projects";
import { HOME_URL, SITE_ORIGIN } from "@/data/site";

describe("SEO Canonical & URL Integrity", () => {
  it("defines the approved production host and homepage", () => {
    expect(SITE_ORIGIN).toBe("https://www.arunx.xyz");
    expect(HOME_URL).toBe("https://www.arunx.xyz/");
  });

  it("aligns the canonical, sitemap, Open Graph and public links", () => {
    const canonical = metadata.alternates?.canonical;
    expect(typeof canonical).toBe("string");
    expect(new URL(String(canonical), metadata.metadataBase ?? HOME_URL).href).toBe(HOME_URL);
    expect(sitemap().map((entry) => entry.url)).toEqual([HOME_URL]);
    expect(metadata.openGraph?.url).toBe(HOME_URL);
    expect(personal.website).toBe(HOME_URL);
    expect(projects.find((p) => p.id === "portfolio-website")?.liveDemo).toBe(HOME_URL);
  });

  it("ensures no legacy or local domains exist in active project URLs", () => {
    for (const project of projects) {
      if (project.liveDemo) {
        expect(project.liveDemo).not.toContain("arunsingh.xyz");
        expect(project.liveDemo).not.toContain("localhost");
      }
    }
  });
});
