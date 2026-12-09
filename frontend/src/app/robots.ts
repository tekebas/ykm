import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const isProd = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === "production" : process.env.SITE_ENV === "production";
  if (!isProd) return { rules: [{ userAgent: "*", disallow: "/" }] }; // staging/preview indekslenmez
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/teklif-al/tesekkurler/"] }],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
