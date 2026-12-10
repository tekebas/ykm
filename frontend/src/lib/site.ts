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
 * Marka logosu (ykmgrup.com'daki resmi logodan; koyu sürüm beyaz zemin için türetildi). 808×338 PNG.
 * Kurum bilgilerinde Logo seçilirse JSON-LD onu kullanır, yoksa bunu.
 */
export const BRAND_LOGO = {
  dark: "/brand/logo-dark.png",
  white: "/brand/logo-white.png",
  width: 808,
  height: 338,
};
