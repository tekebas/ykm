import { KB_SLUGS } from "../lib/kb/slugs.generated";

/**
 * Site dilleri (12/2026): Türkçe ana dil, adresleri öneksiz (/hakkimizda/). İngilizce /en/, Arapça /ar/ (sağdan sola).
 * Bu dosya istemci ve sunucuda, proxy'de de kullanılır: yalnız sabitler ve saf fonksiyonlar.
 */
export const LANGS = ["tr", "en", "ar"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "tr";

export const isLang = (v: string | null | undefined): v is Lang => !!v && (LANGS as readonly string[]).includes(v);

export const LANG_META: Record<Lang, { label: string; short: string; dir: "ltr" | "rtl"; og: string; intl: string; hreflang: string }> = {
  tr: { label: "Türkçe", short: "TR", dir: "ltr", og: "tr_TR", intl: "tr-TR", hreflang: "tr" },
  en: { label: "English", short: "EN", dir: "ltr", og: "en_US", intl: "en-GB", hreflang: "en" },
  // Rakamlar Batı (Latin) rakamlarıyla: metindeki tutarlar ve telefonlarla tutarlı
  ar: { label: "العربية", short: "ع", dir: "rtl", og: "ar_AR", intl: "ar-u-nu-latn", hreflang: "ar" },
};

/** Dil öneki: tr → "", en → "/en". */
export const langPrefix = (lang: Lang) => (lang === DEFAULT_LANG ? "" : `/${lang}`);

/**
 * Kod içindeki (CMS dışı) sayfaların adres parçaları. Türkçe yol iç rota; çeviri adresleri İngilizce
 * kelimelerle (Arapçada da: paylaşılınca okunur kalsın). Proxy çeviri adresini iç rotaya yeniden yazar.
 * CMS sayfalarının çeviri adresleri panelde (slug) tanımlıdır ve buraya girmez.
 */
export const STATIC_SEGMENTS: { tr: string; intl: string }[] = [
  { tr: "/kentsel-donusum/bilgi-bankasi/", intl: "/urban-transformation/knowledge-base/" },
  { tr: "/kentsel-donusum/daire-yapilari/", intl: "/urban-transformation/apartment-types/" },
  { tr: "/kentsel-donusum/hesaplama/", intl: "/urban-transformation/calculators/" },
  { tr: "/kentsel-donusum/imar-durumu/", intl: "/urban-transformation/zoning-status/" },
  { tr: "/teklif-al/", intl: "/get-a-quote/" },
];

/** Çeviri adresinin dil öneki sonrası parçası (ör. /urban-transformation/knowledge-base/x/) → iç Türkçe rota. */
export function internalStaticPath(rest: string): string | null {
  for (const s of STATIC_SEGMENTS) if (rest.startsWith(s.intl)) return s.tr + rest.slice(s.intl.length);
  return null;
}

/**
 * İç Türkçe rota kod sayfasıysa çeviri adresi parçası, değilse null. `lang` verilirse bilgi bankası
 * maddesinin slug'ı da o dildeki slug'a çevrilir (yoksa Türkçe slug kalır).
 */
export function publicStaticPath(trPath: string, lang?: Lang): string | null {
  for (const s of STATIC_SEGMENTS) {
    if (!trPath.startsWith(s.tr)) continue;
    let rest = trPath.slice(s.tr.length);
    if (lang && s.tr === KB_TR_BASE) {
      const slug = rest.replace(/\/$/, "");
      const own = KB_SLUGS[slug]?.[lang as "en" | "ar"];
      if (own) rest = `${own}/`;
    }
    return s.intl + rest;
  }
  return null;
}

const KB_TR_BASE = "/kentsel-donusum/bilgi-bankasi/";

/** Yoldaki dil öneki: /en/x/ → { lang: "en", rest: "/x/" }; öneksiz → tr. */
export function splitLang(path: string): { lang: Lang; rest: string } {
  const m = path.match(/^\/(en|ar)(\/.*|$)/);
  return m ? { lang: m[1] as Lang, rest: m[2] || "/" } : { lang: DEFAULT_LANG, rest: path };
}
