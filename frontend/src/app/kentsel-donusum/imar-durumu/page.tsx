import type { Metadata } from "next";

import { Crumbs, KdSubnav } from "@/components/kb/KbChrome";
import { ZoningLookup } from "@/components/zoning/ZoningLookup";
import { getSiteInfo } from "@/lib/cms";
import { staticMetadata } from "@/lib/seo";
import { ZONING_PUBLIC } from "@/lib/zoning";

export const revalidate = 3600;

const PATH = "/kentsel-donusum/imar-durumu/";
const TITLE = "Ada Parsel İmar Durumu Sorgulama (İstanbul)";
const DESCRIPTION = "İstanbul'da ada ve parsel numarasıyla imar durumu: emsal, kat adedi ve kullanım bilgisi.";

export async function generateMetadata(): Promise<Metadata> {
  // Deneme aşaması: site sahibi onaylayana kadar noindex ve bağlantısız (bkz. lib/zoning/types.ts)
  return staticMetadata(await getSiteInfo(), { title: TITLE, description: DESCRIPTION, path: PATH, noindex: !ZONING_PUBLIC });
}

export default async function Page() {
  const site = await getSiteInfo();
  const districts = [...site.served_districts].sort((a, b) => a.name.localeCompare(b.name, "tr")).map((d) => ({ name: d.name, slug: d.slug }));
  return (
    <>
      <KdSubnav />
      <Crumbs items={[{ name: "Kentsel Dönüşüm", path: "/kentsel-donusum/" }, { name: "İmar durumu sorgulama", path: PATH }]} />
      <header className="container-x pb-8 pt-6 md:pb-12 md:pt-10">
        <p className="eyebrow text-gilt">Yalnız İstanbul</p>
        <h1 className="display mt-4 max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl">Ada ve parsel ile imar durumu</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-700 md:text-xl">
          Arsanızın alanını, emsalini, kat adedini ve kullanım kararını ada ve parsel numarasıyla sorgulayın. Bilgiler İBB
          e-Plan ve ilçe belediyesinin e-İmar sisteminden anlık alınır.
        </p>
      </header>
      <section className="container-x pb-16 md:pb-24">
        <ZoningLookup districts={districts} />
      </section>
    </>
  );
}
