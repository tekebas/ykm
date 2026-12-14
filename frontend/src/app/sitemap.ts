import type { MetadataRoute } from "next";

import { emptyOnError, listAllPages, type IndexedPage } from "@/lib/cms";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

/**
 * Dinamik sitemap: Wagtail'de yayında ve indekslenebilir her sayfa (kurumsal, rehberler, 39 ilçe, projeler,
 * yasal) panelden eklenip yayımlanınca kendiliğinden girer; temsili/noindex sayfalar girmez.
 * Projelerde kapak, galeri ve kat planı görselleri image sitemap olarak eklenir (Google Görseller).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = await listAllPages().catch(emptyOnError<IndexedPage>);
  const entries: MetadataRoute.Sitemap = pages
    .filter((p) => !p.noindex)
    .map((p) => ({
      url: absoluteUrl(p.path),
      lastModified: p.lastmod ?? undefined,
      ...(p.images?.length ? { images: p.images.map((src) => (src.startsWith("http") ? src : absoluteUrl(src))) } : {}),
    }));
  // Sihirbaz CMS dışı bir route; yalnız parametresiz URL girer
  entries.push({ url: absoluteUrl("/teklif-al/") });
  return entries;
}
