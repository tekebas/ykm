import type { Metadata } from "next";

import { DEFAULT_LANG, LANG_META, LANGS, type Lang } from "@/i18n/config";
import { makeT } from "@/i18n/translate";

import { hasMarkdown, toMdPath } from "./md-path";
import { absoluteUrl, DEFAULT_OG_IMAGE } from "./site";
import type { BasePage, Image, SiteInfo } from "./types";

/** Sayfanın dil karşılıkları (Türkçe/İngilizce/Arapça yollar). */
export type Alternates = Partial<Record<Lang, string>>;

/**
 * hreflang: sayfanın yayındaki her dil karşılığı + x-default (Türkçe; yoksa ilk bulunan).
 * Yalnız kendisi olan sayfada (çeviri yok) hreflang yazılmaz.
 */
export function hreflangs(alternates?: Alternates): Record<string, string> | undefined {
  if (!alternates) return undefined;
  const present = LANGS.filter((l) => alternates[l]);
  if (present.length < 2) return undefined;
  const out: Record<string, string> = {};
  for (const l of present) out[LANG_META[l].hreflang] = absoluteUrl(alternates[l]!);
  out["x-default"] = absoluteUrl(alternates[DEFAULT_LANG] ?? alternates[present[0]]!);
  return out;
}

/** Diğer dillerin OpenGraph yerel kodları (og:locale:alternate). */
const ogAlternates = (lang: Lang, alternates?: Alternates) =>
  alternates ? LANGS.filter((l) => l !== lang && alternates[l]).map((l) => LANG_META[l].og) : undefined;

/** Kurumun kısa tanıtımı (CMS'te Türkçe); çeviri sitesinde sözlükteki karşılığı. */
export function orgDescription(site: SiteInfo | null, lang: Lang): string {
  const text = site?.organization.short_description ?? "";
  return text ? makeT(lang)(text) : "";
}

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
 * Arama sonucu açıklaması: Google masaüstünde ~155-160 karakter gösterir. Uzun ya da 160'ta kesilmiş
 * (yarım kelimeyle biten) metni tam cümlede, olmazsa kelime sınırında bitirir; yarım kelime görünmez.
 */
export function clipDescription(text: string | null | undefined, max = 158): string | undefined {
  const s = (text ?? "").replace(/\s+/g, " ").trim();
  if (!s) return undefined;
  const hardCut = s.length >= 160 && !/[.!?…)"']$/.test(s);
  if (s.length <= max && !hardCut) return s;
  const head = s.slice(0, Math.min(max, s.length));
  const sentence = head.match(/^.*[.!?](?=\s|$)/)?.[0];
  if (sentence && sentence.length >= 90) return sentence;
  const words = head.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[\s,;:–—-]+$/, "");
  return `${words}…`;
}

/**
 * Proje başlığı: içe aktarmanın ürettiği "Ad — İlçe | Konut Projesi" kalıbı marka içermez. Marka adı
 * aramalarda ve yapay zekâ özetlerinde projeyi firmaya bağlar: "Ad, İlçe | Kanca İnşaat".
 * Editörün elle yazdığı başka bir başlığa dokunulmaz.
 */
function projectTitle(raw: string, brand?: string): string {
  const m = raw.match(/^(.+?)(?:\s+—\s+(.+?))?\s*\|\s*(?:Konut Projesi|Residential Project|مشروع سكني)$/);
  if (!m || !brand) return raw;
  const [, name, district] = m;
  return `${name}${district && !name.includes(district) ? `, ${district}` : ""} | ${brand}`;
}

/** <link rel="alternate" type="text/markdown">: sayfanın Markdown sürümü (yalnız indekslenebilir sayfalarda). */
const markdownType = (path: string) => (hasMarkdown(path) ? { "text/markdown": absoluteUrl(toMdPath(path)) } : undefined);

/**
 * Sayfa metadata'sı: title, description, canonical, robots, OpenGraph, Twitter.
 * Editör SEO başlığına markayı kendisi yazdıysa ("… | Kanca İnşaat") şablon ikinci kez eklemez.
 */
export function pageMetadata(
  page: BasePage,
  path: string,
  site: SiteInfo | null = null,
  opts: { lang?: Lang; alternates?: Alternates } = {},
): Metadata {
  const lang = opts.lang ?? DEFAULT_LANG;
  const brand = site?.organization.brand_name;
  const type = page.meta.type.replace(/^pages\./, "");
  const seo = page.meta.seo_title || page.title;
  const raw = type === "ProjectPage" ? projectTitle(seo, brand) : seo;
  const hasBrand = raw.includes("|") || (!!brand && raw.trim().endsWith(brand));
  const title = hasBrand ? { absolute: raw } : raw;
  const fullTitle = hasBrand || !brand ? raw : `${raw} | ${brand}`;
  // Proje: içe aktarma açıklamayı 160'ta kesik saklar; tam özet varsa ondan kırpılır
  const summary = type === "ProjectPage" ? (page as { summary?: string }).summary : undefined;
  const stored = page.meta.search_description || page.search_description;
  const description = clipDescription(summary && stored && summary.startsWith(stored.slice(0, 120)) ? summary : stored);
  const url = absoluteUrl(path);
  // Proje sayfası: ayrı paylaşım görseli yoksa kapak (1200x630) — her proje kendi fotoğrafıyla paylaşılır
  const image = shareImage(site, page.og_image ?? (page as { cover_share?: Image | null }).cover_share);
  const isArticle = ARTICLE_TYPES.has(type);
  return {
    title,
    description,
    alternates: { canonical: url, languages: hreflangs(opts.alternates), types: page.noindex ? undefined : markdownType(path) },
    robots: page.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: isArticle ? "article" : "website",
      locale: LANG_META[lang].og,
      alternateLocale: ogAlternates(lang, opts.alternates),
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
  opts: {
    title: string;
    description: string;
    path: string;
    noindex?: boolean;
    /** Sayfanın Markdown sürümü var (lib/page-md.ts) */
    markdown?: boolean;
    article?: { modified?: string };
    lang?: Lang;
    alternates?: Alternates;
  },
): Metadata {
  const lang = opts.lang ?? DEFAULT_LANG;
  const brand = site?.organization.brand_name;
  const url = absoluteUrl(opts.path);
  const image = shareImage(site);
  const fullTitle = brand ? `${opts.title} | ${brand}` : opts.title;
  const description = clipDescription(opts.description);
  return {
    title: opts.title,
    description,
    alternates: { canonical: url, languages: hreflangs(opts.alternates), types: opts.markdown ? markdownType(opts.path) : undefined },
    robots: opts.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: opts.article ? "article" : "website",
      locale: LANG_META[lang].og,
      alternateLocale: ogAlternates(lang, opts.alternates),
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
