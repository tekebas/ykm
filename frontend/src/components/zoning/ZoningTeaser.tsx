import Link from "next/link";

import { getSiteInfo } from "@/lib/cms";
import { ZONING_PATH } from "@/lib/zoning/path";

import { ZoningTeaserForm } from "./ZoningTeaserForm";

/** Ana sayfa bandı: ada/parsel ile imar durumu sorgusuna giriş. */
export async function ZoningTeaser() {
  const site = await getSiteInfo();
  const districts = [...site.served_districts].sort((a, b) => a.name.localeCompare(b.name, "tr")).map((d) => ({ name: d.name, slug: d.slug }));
  return (
    <section aria-labelledby="imar-sorgu" className="tone-navy bg-night text-fg">
      <div className="container-x grid gap-8 py-12 md:py-20 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div className="lg:col-span-5">
          <p className="eyebrow text-gilt">İstanbul · ücretsiz</p>
          <h2 id="imar-sorgu" className="display mt-4 text-[2.2rem] font-semibold leading-[1.06] md:text-5xl">
            Arsanızın imar durumu
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-stone-600">
            Ada ve parsel numarasıyla parselinizi haritada sınırlarıyla görün; alan, emsal, kat adedi ve plan kararını öğrenin.
          </p>
          <Link href={ZONING_PATH} className="link-nav mt-5 inline-flex min-h-11 items-center text-[15px] font-medium uppercase tracking-[0.08em] text-gilt">
            Sorgu sayfasına git <span aria-hidden="true">&nbsp;→</span>
          </Link>
        </div>
        <div className="lg:col-span-7">
          <ZoningTeaserForm districts={districts} path={ZONING_PATH} />
        </div>
      </div>
    </section>
  );
}
