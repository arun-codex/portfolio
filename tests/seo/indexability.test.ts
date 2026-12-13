import { describe, expect, it } from "vitest";
import { metadata } from "@/app/layout";

describe("SEO Indexability & Crawl Directives", () => {
  it("explicitly allows indexing and following links", () => {
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
  });

  it("configures Googlebot directives with full snippets and large image previews", () => {
    expect(metadata.robots).toMatchObject({
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    });
  });

  it("does not specify blocking directives on the homepage", () => {
    const serialized = JSON.stringify(metadata.robots);
    for (const directive of ['"index":false', '"follow":false', "noindex", "nofollow", "nosnippet"]) {
      expect(serialized).not.toContain(directive);
    }
  });
});
