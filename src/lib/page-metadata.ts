import type { Metadata } from "next";
import { SITE_ORIGIN, X_HANDLE } from "@/data/site";

export function portfolioPageMetadata(path: string, title: string, description: string): Metadata {
  const canonical = `${SITE_ORIGIN}${path}`;
  return {
    title, description, alternates: { canonical },
    openGraph: { type: "website", locale: "en_US", siteName: "Arun Kumar Portfolio", url: canonical, title: `${title} | Arun Kumar`, description, images: [{ url: "/images/og-image.png", width: 1200, height: 630, alt: "Arun Kumar portfolio" }] },
    twitter: { card: "summary_large_image", creator: X_HANDLE, title: `${title} | Arun Kumar`, description, images: ["/images/og-image.png"] },
  };
}
