import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/site";

// Ortam değişkeni istek anında okunur: aynı imaj hem staging'de hem canlıda çalışabilir
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  const isProd = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : process.env.SITE_ENV === "production";
  const indexable = isProd || process.env.SITE_INDEXABLE === "1";
  if (!indexable) return { rules: [{ userAgent: "*", disallow: "/" }] }; // staging/preview indekslenmez
  return {
    // Yapay zekâ arama botları (OAI-SearchBot, PerplexityBot, Google-Extended, ClaudeBot…) "*" kuralıyla
    // içeriğe erişir: GEO için kaynak gösterilebilir olmak istiyoruz. Sihirbaz adımları ayrı URL üretmez;
    // ?ilce=/?talep= gibi parametreli girişler canonical ile /teklif-al/'a toplanır.
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
