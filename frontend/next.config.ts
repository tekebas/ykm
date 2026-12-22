import type { NextConfig } from "next";

/**
 * Ortam değişkenleri (bu dosya `next build` sırasında okunur; başlıklar ve yönlendirmeler derlenmiş
 * çıktıya yazılır — Docker'da build argümanı olarak verin):
 *   CMS_API_URL       Django/Wagtail iç adresi. `/media/images/*` ve `/documents/*` buraya yönlendirilir.
 *   CMS_MEDIA_HOST    CMS görselleri S3/CDN'den geliyorsa o adres (ör. https://cdn.ornek.com). Boşsa görseller
 *                     aynı origin'den `/media/...` olarak sunulur (dosya sistemi deposu).
 *   UPLOAD_ORIGIN     Teklif eklerinin tarayıcıdan imzalı POST ile gittiği özel bucket'ın origin'i (CSP connect-src).
 *   NEXT_PUBLIC_BASE_PATH  Alt yolda yayın (ör. /ykm). Alan adına taşınınca boş.
 *   NEXT_PUBLIC_GA_ID / NEXT_PUBLIC_GTM_ID  Ölçüm kimlikleri (boşsa ölçüm ve çerez bandı yok), bkz. src/lib/analytics.ts
 *   SITE_ENV          production → HSTS + zorunlu CSP. Alan adı HTTPS'te yayındaysa (SITE_INDEXABLE=1) de aynı;
 *                     önizleme/yerelde CSP yalnız raporlanır (Report-Only). Acil geri dönüş: CSP_REPORT_ONLY=1.
 */
const CMS = (process.env.CMS_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const cmsMedia = process.env.CMS_MEDIA_HOST ? new URL(process.env.CMS_MEDIA_HOST) : null;
const uploadOrigin = process.env.UPLOAD_ORIGIN ? new URL(process.env.UPLOAD_ORIGIN).origin : "";
const isProd = process.env.SITE_ENV === "production";
// Arama motorlarına açık mı: canlı ortam ya da SITE_INDEXABLE=1 (alan adı yayında, ortam henüz staging)
const indexable = isProd || process.env.SITE_INDEXABLE === "1";
const isDev = process.env.NODE_ENV === "development";
// Sıkı güvenlik başlıkları (zorunlu CSP + HSTS): site gerçek alan adında HTTPS ile yayındaysa. Turnstile
// anahtarları yüzünden ortam hâlâ "staging" olsa da tarayıcı korumaları beklemez.
const strict = indexable && process.env.CSP_REPORT_ONLY !== "1";

const TURNSTILE = "https://challenges.cloudflare.com";
// Ölçüm (GA4/GTM) yalnız kimlik verilmişse CSP'ye eklenir; betik çerez onayından sonra yüklenir
const ANALYTICS = process.env.NEXT_PUBLIC_GA_ID || process.env.NEXT_PUBLIC_GTM_ID;
const GTAG_SCRIPT = ANALYTICS ? " https://*.googletagmanager.com" : "";
// İmar sorgusu haritası: OpenStreetMap karoları (yalnız görsel; çerez yok)
const MAP_TILES = " https://tile.openstreetmap.org";
const GTAG_CONNECT = ANALYTICS
  ? " https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://*.g.doubleclick.net https://www.google.com"
  : "";

// Next.js satır içi betik ürettiği (RSC yükü, JSON-LD) için 'unsafe-inline' gerekir; nonce tabanlı CSP tüm
// sayfaları dinamik yapar ve ISR'ı bozar. Asıl kazanç: üçüncü taraf betik/çerçeve/bağlantı yalnız beyaz listeden.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${TURNSTILE}${GTAG_SCRIPT}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${MAP_TILES}${cmsMedia ? ` ${cmsMedia.origin}` : ""}${GTAG_CONNECT}`,
  "font-src 'self'",
  `connect-src 'self' ${TURNSTILE}${GTAG_CONNECT}${uploadOrigin ? ` ${uploadOrigin}` : ""}${isDev ? " ws:" : ""}`,
  `frame-src ${TURNSTILE}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
  ...(strict ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: strict ? "Content-Security-Policy" : "Content-Security-Policy-Report-Only", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // İlk yayında 30 gün; HTTPS oturunca HSTS_MAX_AGE=31536000 yapın.
  ...(strict
    ? [{ key: "Strict-Transport-Security", value: `max-age=${process.env.HSTS_MAX_AGE ?? "2592000"}` }]
    : []),
];

const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "") || undefined;

const config: NextConfig = {
  // Kapalı: istemci, /en ve /ar altındaki kod sayfalarını (proxy'nin yeniden yazdığı adresler) [...slug] rotası
  // sanıp önden yükleme isteğini yanlış parçaya atıyor ve her sayfada 404 alıyordu.
  experimental: { optimisticRouting: false },
  output: "standalone",
  basePath, // rewrite/header kaynakları ve <Link> bunu kendisi ekler

  poweredByHeader: false,
  trailingSlash: true, // Wagtail url_path ile birebir: /kentsel-donusum/istanbul/kadikoy/
  images: {
    // Yalnız WebP: AVIF kodlaması küçük sunucuda ilk istekte saniyeler sürüyor (mobilde yavaş ilk açılış)
    formats: ["image/webp"],
    minimumCacheTTL: 60 * 60 * 24 * 30, // rendition adları içerik değişince değişir
    // Göreli `/media/...` görselleri yerel sayılır ve aşağıdaki rewrite ile CMS'ten alınır (SSRF kontrolü
    // gerekmez). S3/CDN kullanılıyorsa yalnız o host'a izin verilir.
    dangerouslyAllowLocalIP: process.env.NEXT_IMAGE_ALLOW_LOCAL_IP === "1",
    remotePatterns: cmsMedia
      ? [{ protocol: cmsMedia.protocol.replace(":", "") as "http" | "https", hostname: cmsMedia.hostname, pathname: "/**" }]
      : [],
  },
  async rewrites() {
    return {
      // Sayfa rotalarından önce değil sonra: Next'in kendi dosyaları her zaman önceliklidir
      afterFiles: [
        { source: "/media/images/:path*", destination: `${CMS}/media/images/:path*` },
        { source: "/documents/:path*", destination: `${CMS}/documents/:path*` },
      ],
    };
  },
  // Hesaplama araçları Kentsel Dönüşüm sayfasına taşındı (12/2026); eski bağlantılar oraya gider
  async redirects() {
    return [{ source: "/hesaplama/", destination: "/kentsel-donusum/hesaplama/", permanent: true }];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Önizleme/staging: robots.txt'ye ek olarak her yanıt noindex (dışarıdan link verilse bile indekslenmez)
      ...(indexable ? [] : [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }]),
      // Teşekkür ekranı ve API asla indekslenmez
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      // Müşteriye özel ön teklif linki: indekslenmez, önbelleğe alınmaz, başka siteye Referer sızdırmaz
      {
        source: "/on-teklif/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      { source: "/brand/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }] },
      { source: "/media/images/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
};

export default config;
