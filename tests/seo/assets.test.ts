import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { metadata } from "@/app/layout";
import manifest from "@/app/manifest";

describe("SEO image assets", () => {
  it("declares dedicated favicon and touch icon sizes", () => {
    expect(metadata.icons).toMatchObject({
      icon: [{ url: "/images/favicon-96.png", sizes: "96x96", type: "image/png" }],
      apple: [{ url: "/images/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    });
    expect(manifest().icons).toEqual([
      { src: "/images/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/images/icon-512.png", sizes: "512x512", type: "image/png" },
    ]);
  });

  it.each([
    ["favicon-96.png", 96, 96],
    ["apple-touch-icon.png", 180, 180],
    ["icon-192.png", 192, 192],
    ["icon-512.png", 512, 512],
    ["og-image.png", 1200, 630],
  ])("matches the actual PNG dimensions of %s", (file, width, height) => {
    const png = readFileSync(join(process.cwd(), "public", "images", file));
    expect(png.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(png.readUInt32BE(16)).toBe(width);
    expect(png.readUInt32BE(20)).toBe(height);
  });
});
