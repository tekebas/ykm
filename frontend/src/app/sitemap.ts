import type { MetadataRoute } from "next";

import { emptyOnError, listAllPages, type IndexedPage } from "@/lib/cms";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await listAllPages().catch(emptyOnError<IndexedPage>);
  const entries: MetadataRoute.Sitemap = pages
    .filter((p) => !p.noindex)
    .map((p) => ({ url: absoluteUrl(p.path), lastModified: p.lastmod ?? undefined }));
  // Sihirbaz CMS dışı bir route; yalnız parametresiz URL girer
  entries.push({ url: absoluteUrl("/teklif-al/") }, { url: absoluteUrl("/hesaplama/") });
  return entries;
}
