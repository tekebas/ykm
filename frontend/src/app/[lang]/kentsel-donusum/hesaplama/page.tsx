import type { Metadata } from "next";

import { Calculators } from "@/components/calculators/Calculators";
import { JsonLd } from "@/components/JsonLd";
import { Crumbs, KbFooterCta, KdSubnav } from "@/components/kb/KbChrome";
import { getSiteInfo } from "@/lib/cms";
import { webAppLd } from "@/lib/jsonld";
import { staticMetadata } from "@/lib/seo";

const PATH = "/kentsel-donusum/hesaplama/";
const TITLE = "Kentsel Dönüşüm Hesaplama Araçları";
const DESCRIPTION =
  "Binanız için ön hesaplama: emsal ve daire kapasitesi, inşaat maliyeti, devlet destekleri ve kredi taksiti. Sonuçlar genel varsayımlara dayanır, kesin değildir.";

export async function generateMetadata(): Promise<Metadata> {
  return staticMetadata(await getSiteInfo(), { title: TITLE, description: DESCRIPTION, path: PATH });
}

/** Hesaplama araçları: Kentsel Dönüşüm sayfası mobilde çok uzadığı için ayrı sayfaya alındı (12/2026). */
export default function Page() {
  return (
    <>
      <KdSubnav current={PATH} />
      <Crumbs items={[{ name: "Kentsel Dönüşüm", path: "/kentsel-donusum/" }, { name: "Hesaplama", path: PATH }]} />
      <header className="container-x pb-8 pt-6 md:pb-12 md:pt-10">
        <p className="eyebrow text-gilt">Hesaplama araçları</p>
        <h1 className="display mt-4 max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl">Binanız için ön hesaplama</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-700 md:text-xl">
          Arsanıza kaç daire sığar, inşaat ne kadar tutar, hangi devlet desteğinden ne kadar alırsınız? Üç araçla kabaca görün; kesin rakamlar
          için bizimle görüşün.
        </p>
      </header>
      <div className="tone-ivory bg-raised text-fg">
        <div className="container-x py-10 md:py-16">
          <Calculators />
        </div>
      </div>
      <KbFooterCta />
      <JsonLd
        data={webAppLd({
          name: TITLE,
          description: DESCRIPTION,
          path: PATH,
          featureList: ["Emsal ve daire kapasitesi", "İnşaat maliyeti", "Devlet destekleri ve kredi taksiti"],
        })}
      />
    </>
  );
}
