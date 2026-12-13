import type { MetadataRoute } from "next";
import { HOME_URL } from "@/data/site";

export default function sitemap(): MetadataRoute.Sitemap {
  // Add lastModified only when a reliable significant-content update date is available.
  return [{ url: HOME_URL }];
}
