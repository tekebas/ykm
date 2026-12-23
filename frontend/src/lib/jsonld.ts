import { DEFAULT_LANG, LANGS, type Lang } from "@/i18n/config";
import { makeT } from "@/i18n/translate";
import { localizeWith } from "@/i18n/localize";

import { absoluteMediaUrl, absoluteUrl, BRAND_LOGO, DEFAULT_OG_IMAGE, SITE_URL } from "./site";
import { FOUNDING, SUB_BRANDS } from "./brands";
import { SERVICES } from "./geo";
import type { SiteInfo, StreamBlock } from "./types";

type Json = Record<string, unknown>;

/** schema.org inLanguage (BCP 47) */
export const IN_LANGUAGE: Record<Lang, string> = { tr: "tr-TR", en: "en", ar: "ar" };

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/**
 * Adres/koordinat → harita bağlantısı (Google Haritalar arama URL'si). Sayfaya harita gömülmez:
 * üçüncü taraf iframe hem ağırlık hem çerez/KVKK yükü getirir; kullanıcı tıklarsa açılır.
 */
export function mapUrl(o: SiteInfo["organization"]): string | null {
  if (o.geo) return `https://www.google.com/maps/search/?api=1&query=${o.geo.lat},${o.geo.lng}`;
  const parts = [o.address.street_address, o.address.district, o.address.city].filter(Boolean);
  if (!o.address.street_address) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(", "))}`;
}

/** Organization + GeneralContractor (LocalBusiness alt tipi). areaServed hizmet ilçelerinden gelir. */
export function organizationLd(site: SiteInfo, lang: Lang = DEFAULT_LANG): Json {
  const { organization: o, served_districts, serves_all_istanbul } = site;
  const t = makeT(lang);
  const services = SERVICES.map((s) => ({ ...s, name: t(s.name), text: t(s.text) }));
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "GeneralContractor"],
    "@id": ORG_ID,
    name: o.brand_name,
    legalName: o.legal_name,
    url: SITE_URL,
    description: orgDescriptionFor(o.short_description, lang) || undefined,
    logo: o.logo
      ? { "@type": "ImageObject", url: absoluteMediaUrl(o.logo.url), width: o.logo.width, height: o.logo.height }
      : { "@type": "ImageObject", url: absoluteUrl(BRAND_LOGO.png), width: BRAND_LOGO.width, height: BRAND_LOGO.height },
    // LocalBusiness alt tipleri için önerilen alan: paylaşım görseli yoksa logo
    image: absoluteMediaUrl(o.share_image?.url ?? o.logo?.url ?? BRAND_LOGO.png),
    telephone: o.phone || undefined,
    email: o.email || undefined,
    foundingDate: String(o.founding_year ?? FOUNDING.year),
    founder: { "@type": "Person", name: FOUNDING.founder },
    // Marka mimarisi: YKM ve Bir İstanbul Yapı, Kanca İnşaat'ın kuruluşlarıdır
    subOrganization: SUB_BRANDS.map((b) => ({ "@type": "Organization", name: b.name, url: b.url, parentOrganization: { "@id": ORG_ID } })),
    openingHours: o.opening_hours || undefined,
    address: o.address.street_address
      ? {
          "@type": "PostalAddress",
          streetAddress: o.address.street_address,
          addressLocality: o.address.district,
          addressRegion: o.address.city,
          postalCode: o.address.postal_code,
          addressCountry: o.address.country,
        }
      : undefined,
    geo: o.geo ? { "@type": "GeoCoordinates", latitude: o.geo.lat, longitude: o.geo.lng } : undefined,
    hasMap: mapUrl(o) ?? undefined,
    // Tüm ilçeler hizmet bölgesindeyse 39 ilçeyi saymak yerine şehri ver
    areaServed: serves_all_istanbul
      ? { "@type": "City", name: "İstanbul", addressCountry: "TR" }
      : served_districts.map((d) => ({ "@type": "AdministrativeArea", name: `${d.name}, İstanbul` })),
    // GEO: yapay zekâ motorlarının firmayı hangi konularla eşleştireceği (hizmetler + yasal çerçeve)
    knowsAbout: [
      t("Kentsel dönüşüm"),
      t("6306 sayılı Afet Riski Altındaki Alanların Dönüştürülmesi Hakkında Kanun"),
      t("Konut inşaatı"),
      ...services.filter((s) => s.path !== "/teklif-al/").map((s) => s.name),
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: t("Hizmetler"),
      itemListElement: services.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: s.name, description: s.text, url: absoluteUrl(localizeStatic(s.path, lang)) },
      })),
    },
    sameAs: o.same_as.length ? o.same_as : undefined,
    contactPoint: o.phone
      ? {
          "@type": "ContactPoint",
          telephone: o.phone,
          contactType: "customer service",
          availableLanguage: ["Turkish", "English", "Arabic"],
          areaServed: { "@type": "City", name: "İstanbul" },
        }
      : undefined,
  };
}

/** WebSite: site adı (Google "site name") ve yayıncı. Site içi arama olmadığı için SearchAction yok. */
export function websiteLd({ organization: o }: SiteInfo): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: o.brand_name,
    alternateName: o.legal_name && o.legal_name !== o.brand_name ? o.legal_name : undefined,
    url: `${SITE_URL}/`,
    // Tek WebSite düğümü, üç dil (/, /en/, /ar/); sayfa düğümleri kendi dilini taşır
    inLanguage: LANGS.map((l) => IN_LANGUAGE[l]),
    publisher: { "@id": ORG_ID },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  };
}

const stripHtml = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

/** Sayfada görünen SSS bloklarındaki soru-cevap çiftleri (düz metin). */
export function faqItems(blocks: StreamBlock[]): { q: string; a: string }[] {
  return blocks
    .filter((b) => b.type === "faq")
    .flatMap((b) => (b.value as { items: { question: string; answer: string }[] }).items ?? [])
    .map((i) => ({ q: i.question, a: stripHtml(i.answer) }));
}

/** FAQPage yalnız sayfada GÖRÜNEN SSS bloklarından üretilir. */
export function faqLd(blocks: StreamBlock[], lang: Lang = DEFAULT_LANG): Json | null {
  return faqPairsLd(faqItems(blocks), lang);
}

/** İlçe rehberinin konusu olan yer: AdministrativeArea (Place alt tipi), İstanbul'un içinde. */
export function placeLd(opts: { district: string; path: string; lang?: Lang }): Json {
  return {
    "@context": "https://schema.org",
    "@type": "AdministrativeArea",
    "@id": `${absoluteUrl(opts.path)}#yer`,
    name: `${opts.district}, İstanbul`,
    containedInPlace: { "@type": "City", name: "İstanbul", addressCountry: "TR" },
  };
}

export function serviceLd(opts: {
  lang?: Lang;
  name: string;
  description?: string;
  path: string;
  areaName?: string;
  areaId?: string;
}): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    serviceType: makeT(opts.lang ?? DEFAULT_LANG)("Kentsel dönüşüm"),
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    provider: { "@id": ORG_ID },
    areaServed: opts.areaId
      ? { "@id": opts.areaId }
      : opts.areaName
        ? { "@type": "AdministrativeArea", name: opts.areaName }
        : undefined,
  };
}

export function articleLd(opts: {
  lang?: Lang;
  headline: string;
  path: string;
  dateModified?: string | null;
  datePublished?: string | null;
  description?: string;
  aboutId?: string;
  /** Google Article önerisi: görsel. Verilmezse sitenin paylaşım görseli. */
  image?: string | null;
  /** Maddenin dayandığı kaynaklar (mevzuat, Bakanlık): GEO'da alıntı güvenilirliği */
  citations?: { title: string; url: string; publisher?: string }[];
}): Json {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: opts.headline,
    description: opts.description,
    about: opts.aboutId ? { "@id": opts.aboutId } : undefined,
    mainEntityOfPage: absoluteUrl(opts.path),
    inLanguage: IN_LANGUAGE[opts.lang ?? DEFAULT_LANG],
    image: absoluteMediaUrl(opts.image || DEFAULT_OG_IMAGE.url),
    citation: opts.citations?.length
      ? opts.citations.map((c) => ({
          "@type": "CreativeWork",
          name: c.title,
          url: c.url,
          publisher: c.publisher ? { "@type": "Organization", name: c.publisher } : undefined,
        }))
      : undefined,
    datePublished: opts.datePublished ?? undefined,
    dateModified: opts.dateModified ?? opts.datePublished ?? undefined,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
  };
}

/** Konut projesi: ApartmentComplex (Place > Residence). Temsili projeler için ÜRETİLMEZ. */
export function projectLd(opts: {
  lang?: Lang;
  name: string;
  description: string;
  path: string;
  image?: string | null;
  /** Galeri görselleri: Google görsel sonuçları ve AI özetleri için tüm fotoğraflar */
  images?: string[];
  district?: string | null;
  units?: number | null;
}): Json {
  const imgs = [...new Set([opts.image, ...(opts.images ?? [])].filter((u): u is string => Boolean(u)))].map(absoluteMediaUrl);
  return {
    "@context": "https://schema.org",
    "@type": "ApartmentComplex",
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    inLanguage: IN_LANGUAGE[opts.lang ?? DEFAULT_LANG],
    image: imgs.length > 1 ? imgs : imgs[0],
    numberOfAccommodationUnits: opts.units ?? undefined,
    address: opts.district
      ? { "@type": "PostalAddress", addressLocality: opts.district, addressRegion: "İstanbul", addressCountry: "TR" }
      : undefined,
    containedInPlace: opts.district ? { "@type": "AdministrativeArea", name: `${opts.district}, İstanbul` } : undefined,
  };
}

/** Liste sayfası: ItemList (yalnız gerçek, indekslenebilir öğeler). */
export function itemListLd(name: string, items: { name: string; path: string }[], lang: Lang = DEFAULT_LANG): Json | null {
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    inLanguage: IN_LANGUAGE[lang],
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: absoluteUrl(it.path) })),
  };
}

/** Hakkımızda / İletişim: sayfanın konusu kurumdur (Organization + GeneralContractor, layout'ta tanımlı). */
export function webPageLd(opts: { type: "AboutPage" | "ContactPage" | "WebPage"; name: string; description?: string; path: string; dateModified?: string | null; lang?: Lang }): Json {
  return {
    "@context": "https://schema.org",
    "@type": opts.type,
    name: opts.name,
    description: opts.description || undefined,
    url: absoluteUrl(opts.path),
    inLanguage: IN_LANGUAGE[opts.lang ?? DEFAULT_LANG],
    dateModified: opts.dateModified ?? undefined,
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: opts.type === "WebPage" ? undefined : { "@id": ORG_ID },
    about: opts.type === "WebPage" ? undefined : { "@id": ORG_ID },
  };
}

/** Koddaki (CMS dışı) sayfalar için FAQPage: yalnız sayfada görünen soru-cevaplardan. */
export function faqPairsLd(items: { q: string; a: string }[], lang: Lang = DEFAULT_LANG): Json | null {
  if (!items.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: IN_LANGUAGE[lang],
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/**
 * Proje tanıtım filmi: VideoObject (Google video sonuçları). Yükleme tarihi sayfanın ilk yayın tarihidir;
 * küçük resim kapak görselidir. Tarih ya da görsel yoksa üretilmez (zorunlu alanlar).
 */
export function videoLd(opts: {
  lang?: Lang;
  name: string;
  description: string;
  contentUrl: string;
  thumbnail?: string | null;
  uploadDate?: string | null;
  path: string;
  /** Filmin sayfadaki bölümü */
  anchor?: string;
  /** ISO 8601 süre (PT67S) */
  duration?: string;
  /** Konuşma metni */
  transcript?: string;
}): Json | null {
  if (!opts.thumbnail || !opts.uploadDate) return null;
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: opts.name,
    description: opts.description,
    contentUrl: absoluteMediaUrl(opts.contentUrl),
    thumbnailUrl: absoluteMediaUrl(opts.thumbnail),
    uploadDate: opts.uploadDate,
    ...(opts.duration ? { duration: opts.duration } : {}),
    ...(opts.transcript ? { transcript: opts.transcript } : {}),
    // Filmin konuşma dili Türkçe (çeviri sayfasında da)
    inLanguage: "tr-TR",
    url: `${absoluteUrl(opts.path)}#${opts.anchor ?? "tanitim-filmi"}`,
    publisher: { "@id": ORG_ID },
  };
}

/** Sitedeki ücretsiz araçlar (imar sorgusu, hesaplayıcılar): WebApplication, tarayıcıda çalışır. */
export function webAppLd(opts: { name: string; description: string; path: string; featureList?: string[]; lang?: Lang }): Json {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    applicationCategory: "UtilitiesApplication",
    operatingSystem: makeT(opts.lang ?? DEFAULT_LANG)("Tüm tarayıcılar"),
    inLanguage: IN_LANGUAGE[opts.lang ?? DEFAULT_LANG],
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "TRY" },
    featureList: opts.featureList,
    provider: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}

/** Kurum tanıtım cümlesi: CMS'teki Türkçe metin; çeviri sitesinde sözlükteki karşılığı. */
export function orgDescriptionFor(text: string | null | undefined, lang: Lang): string {
  return text ? makeT(lang)(text) : "";
}

/** Kod sayfası yolunu (/teklif-al/) dile çevirir: CMS haritası gerektirmeyen yollar için. */
function localizeStatic(path: string, lang: Lang): string {
  return localizeWith(path, lang, {});
}

