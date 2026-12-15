import { describe, expect, it } from "vitest";
import { metadata } from "@/app/layout";
import { HOME_URL, SITE_ORIGIN, X_HANDLE } from "@/data/site";

describe("SEO Metadata Configuration", () => {
  it("defines metadataBase with the approved production origin", () => {
    expect(metadata.metadataBase).toBeInstanceOf(URL);
    expect(new URL(metadata.metadataBase!).origin).toBe(SITE_ORIGIN);
  });

  it("configures a clear brand-focused title with template", () => {
    expect(metadata.title).toMatchObject({
      default: "Arun Kumar | Cybersecurity Student & Developer",
      template: "%s | Arun Kumar",
    });
  });

  it("contains an accurate, informative meta description", () => {
    expect(typeof metadata.description).toBe("string");
    const desc = metadata.description as string;
    expect(desc.length).toBeGreaterThan(50);
    expect(desc.length).toBeLessThan(250);
    for (const term of ["Arun Kumar", "BCA", "cybersecurity", "India"]) {
      expect(desc).toContain(term);
    }
  });

  it("configures the canonical and author URL", () => {
    expect(metadata.alternates?.canonical).toBe(HOME_URL);
    expect(metadata.authors).toEqual([{ name: "Arun Kumar", url: HOME_URL }]);
  });

  it("configures complete Open Graph metadata matching the image dimensions", () => {
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      locale: "en_US",
      siteName: "Arun Kumar Portfolio",
      url: HOME_URL,
      images: [{ url: "/images/og-image.png", width: 1200, height: 630 }],
    });
  });

  it("configures the summary card with the owner-confirmed X identity", () => {
    expect(X_HANDLE).toBe("@arunx_xyz");
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      creator: X_HANDLE,
      images: [{ url: "/images/og-image.png" }],
    });
  });

  it("points to web app manifest", () => {
    expect(metadata.manifest).toBe("/manifest.webmanifest");
  });
});
