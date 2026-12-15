import type { MetadataRoute } from "next";
import { SITE_ORIGIN } from "@/data/site";
import { publicRoutes } from "@/data/learning";

export default function sitemap(): MetadataRoute.Sitemap {
  // Only published, canonical content pages; no fabricated modification dates.
  return publicRoutes.map(({ path }) => ({ url: `${SITE_ORIGIN}${path}` }));
}
