import type { MetadataRoute } from "next";

import { listAllPages } from "@/lib/cms";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await listAllPages().catch(() => []);
  const entries: MetadataRoute.Sitemap = pages
    .filter((p) => !p.noindex)
    .map((p) => ({ url: absoluteUrl(p.path), lastModified: p.lastmod ?? undefined }));
  // Sihirbaz CMS dışı bir route; yalnız parametresiz URL girer
  entries.push({ url: absoluteUrl("/teklif-al/") });
  return entries;
}
