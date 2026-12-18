import type { Metadata } from "next";

import { absoluteUrl, DEFAULT_OG_IMAGE } from "./site";
import type { BasePage, Image, SiteInfo } from "./types";

/** Uzun içerik (rehber/proje) Article, diğerleri website olarak paylaşılır. */
const ARTICLE_TYPES = new Set(["DistrictGuidePage", "NeighbourhoodGuidePage", "ProjectPage", "LegalPage"]);

/** Sayfaya özel görsel → Kurum bilgilerindeki varsayılan → sitenin ürettiği marka görseli. */
export function shareImage(site: SiteInfo | null, own?: Image | null) {
  const img = own ?? site?.organization.share_image ?? null;
  return img
    ? { url: img.url, width: img.width, height: img.height, alt: img.alt }
    : { ...DEFAULT_OG_IMAGE, alt: site?.organization.brand_name ?? "" };
}

/**
 * Sayfa metadata'sı: title, description, canonical, robots, OpenGraph, Twitter.
 * Editör SEO başlığına markayı kendisi yazdıysa ("… | Kanca İnşaat") şablon ikinci kez eklemez.
 */
export function pageMetadata(page: BasePage, path: string, site: SiteInfo | null = null): Metadata {
  const raw = page.meta.seo_title || page.title;
  const brand = site?.organization.brand_name;
  const hasBrand = raw.includes("|") || (!!brand && raw.trim().endsWith(brand));
  const title = hasBrand ? { absolute: raw } : raw;
  const fullTitle = hasBrand || !brand ? raw : `${raw} | ${brand}`;
  const description = page.meta.search_description || page.search_description || undefined;
  const url = absoluteUrl(path);
  const type = page.meta.type.replace(/^pages\./, "");
  // Proje sayfası: ayrı paylaşım görseli yoksa kapak (1200x630) — her proje kendi fotoğrafıyla paylaşılır
  const image = shareImage(site, page.og_image ?? (page as { cover_share?: Image | null }).cover_share);
  const isArticle = ARTICLE_TYPES.has(type);
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: page.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: isArticle ? "article" : "website",
      locale: "tr_TR",
      siteName: brand,
      url,
      title: fullTitle,
      description,
      images: [image],
      ...(isArticle
        ? {
            publishedTime: page.meta.first_published_at ?? undefined,
            modifiedTime: page.last_reviewed ?? page.meta.last_published_at ?? undefined,
          }
        : {}),
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [image.url] },
  };
}

/** Koddaki (CMS dışı) sayfalar için metadata: tek canonical, OG ve Twitter kartı. */
export function staticMetadata(
  site: SiteInfo | null,
  opts: { title: string; description: string; path: string; noindex?: boolean; article?: { modified?: string } },
): Metadata {
  const brand = site?.organization.brand_name;
  const url = absoluteUrl(opts.path);
  const image = shareImage(site);
  const fullTitle = brand ? `${opts.title} | ${brand}` : opts.title;
  return {
    title: opts.title,
    description: opts.description,
    alternates: { canonical: url },
    robots: opts.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: opts.article ? "article" : "website",
      locale: "tr_TR",
      siteName: brand,
      url,
      title: fullTitle,
      description: opts.description,
      images: [image],
      ...(opts.article?.modified ? { modifiedTime: opts.article.modified } : {}),
    },
    twitter: { card: "summary_large_image", title: fullTitle, description: opts.description, images: [image.url] },
  };
}
