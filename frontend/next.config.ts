import type { NextConfig } from "next";

const cmsMedia = process.env.CMS_MEDIA_HOST ? new URL(process.env.CMS_MEDIA_HOST) : null;

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  trailingSlash: true, // Wagtail url_path ile birebir: /kentsel-donusum/istanbul/kadikoy/
  images: {
    formats: ["image/avif", "image/webp"],
    // Next 16, özel IP'ye çözülen görsel kaynaklarını (SSRF koruması) reddeder. Yerel geliştirmede
    // CMS localhost'ta olduğu için açıkça izin verilir; canlıda medya genel bir CDN/S3 hostundan gelir.
    dangerouslyAllowLocalIP: process.env.NEXT_IMAGE_ALLOW_LOCAL_IP === "1",
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "8000", pathname: "/media/**" },
      ...(cmsMedia
        ? [{ protocol: cmsMedia.protocol.replace(":", "") as "http" | "https", hostname: cmsMedia.hostname, pathname: "/**" }]
        : []),
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Teşekkür ekranı ve API asla indekslenmez
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default config;
