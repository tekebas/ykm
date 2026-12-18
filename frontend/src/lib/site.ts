/**
 * Alt yolda yayın (ör. http://IP/ykm): next.config `basePath`. Next `<Link>` ve rewrite'lar bunu kendisi ekler;
 * düz `<a>`, `fetch`, `next/image` src ve CMS HTML'indeki linkler için `withBase` kullanılır.
 * Alan adına taşınınca boş bırakılır.
 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");

/** Kök-göreli site içi yol → basePath'li yol. Mutlak URL, `//`, `#`, `tel:` vb. olduğu gibi kalır. */
export const withBase = (url: string) =>
  BASE_PATH && url.startsWith("/") && !url.startsWith("//") && url !== BASE_PATH && !url.startsWith(`${BASE_PATH}/`)
    ? `${BASE_PATH}${url}`
    : url;

/** Tam site adresi; basePath'i içerir (ör. http://104.238.21.247/ykm). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

/** Mutlak URL. Türkçe karakterli yol (Wagtail unicode slug) sitemap/canonical için yüzde-kodlanır; zaten kodluysa tekrar kodlanmaz. */
export const absoluteUrl = (path: string) => {
  const p = path.startsWith("/") ? path : `/${path}`;
  let encoded: string;
  try {
    encoded = encodeURI(decodeURI(p));
  } catch {
    encoded = encodeURI(p);
  }
  return `${SITE_URL}${encoded}`;
};

/** CMS görsel URL'si mutlak değilse (dosya sistemi deposu: `/media/...`) site adresine bağlanır. JSON-LD için. */
export const absoluteMediaUrl = (url: string) => (/^https?:\/\//.test(url) ? url : absoluteUrl(url));

/** Sitenin kendi ürettiği varsayılan paylaşım görseli (Kurum bilgilerinde görsel yoksa). */
export const DEFAULT_OG_IMAGE = { url: "/og-default.png", width: 1200, height: 630, alt: "" };

/** +902323263535 → 0232 326 35 35 (TR sabit/mobil); diğerleri olduğu gibi. */
export function displayPhone(e164: string) {
  const m = e164.replace(/\s/g, "").match(/^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/);
  return m ? `0${m[1]} ${m[2]} ${m[3]} ${m[4]}` : e164;
}

/**
 * Kanca İnşaat logosu "K KANCA": tek, geometrik K monogramı (gövde + iki kol, alt kol altın) + KANCA yazısı,
 * altında İNŞAAT. Monogramda kanca/vinç sembolü yoktur (ufuk, 12/2026). Vektör; yazılar çizgiye çevrilmiş.
 * Üretici: frontend/scripts/build_logo.py (+ render_logo_png.mjs). Oran 394:112.
 * `onDark` koyu zeminde, `onLight` açık zeminde (e-posta, belge). PNG'ler JSON-LD / OG / e-posta içindir.
 */
export const BRAND_LOGO = {
  // ?v: /brand/ dosyaları 7 gün önbelleklenir; logo yeniden üretilince sayı artırılır ki telefonlarda eski logo kalmasın
  onDark: "/brand/logo-on-dark.svg?v=3",
  onLight: "/brand/logo-on-light.svg?v=3",
  png: "/brand/logo-on-light.png",
  pngOnDark: "/brand/logo-on-dark.png",
  width: 1200,
  height: 341,
  /** SVG en-boy oranı (genişlik / yükseklik) */
  ratio: 4.362,
};

/** Kurumsal e-posta: footer'ın en alt satırında ve iletişim alanlarında tek kaynak. */
export const CONTACT_EMAIL = "info@kancainsaat.com.tr";
