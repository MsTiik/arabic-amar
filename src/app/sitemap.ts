import type { MetadataRoute } from "next";

import { getSitePaths } from "@/lib/site-paths";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return getSitePaths().map((path) => ({ url: new URL(path, SITE_URL).href }));
}
