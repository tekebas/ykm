import { readFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

import { getSiteInfo } from "@/lib/cms";

export const revalidate = 86400;

/**
 * Varsayılan paylaşım görseli (1200×630). Kurum bilgilerinde "Varsayılan paylaşım görseli" seçilirse
 * o kullanılır; bu yalnız yedek. Uydurma rakam/proje içermez: marka + hizmet + bölge.
 */
export async function GET() {
  const { organization: o } = await getSiteInfo();
  // Beyaz logo koyu zeminde; dosya okunamazsa marka adı metin olarak yazılır
  const logo = await readFile(path.join(process.cwd(), "public/brand/logo-white.png"))
    .then((b) => `data:image/png;base64,${b.toString("base64")}`)
    .catch(() => null);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "linear-gradient(135deg, #1c1917 0%, #292524 60%, #7c2d12 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} width={287} height={120} alt="" />
        ) : (
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700, letterSpacing: 4 }}>{o.brand_name}</div>
        )}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 700, lineHeight: 1.1 }}>Kentsel Dönüşüm ve İnşaat</div>
          <div style={{ display: "flex", fontSize: 36, marginTop: 24, color: "#fdba74" }}>
            İstanbul · Ücretsiz ön analiz
          </div>
        </div>
        <div style={{ display: "flex", height: 12, width: 240, background: "#c2410c" }} />
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
