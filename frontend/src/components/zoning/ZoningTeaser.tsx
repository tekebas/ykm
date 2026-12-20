import Link from "next/link";

import { getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { getLegalVersions, getSiteInfo } from "@/lib/cms";
import { ZONING_PATH } from "@/lib/zoning/path";

import { ZoningLookup } from "./ZoningLookup";
import { ZoningTeaserForm } from "./ZoningTeaserForm";

async function districtOptions() {
  const [lang, t] = await Promise.all([getLang(), getT()]);
  const site = await getSiteInfo(lang);
  return [...site.served_districts].map((d) => ({ name: t(d.name), slug: d.slug })).sort((a, b) => a.name.localeCompare(b.name, lang));
}

/** Ana sayfa: kentsel dönüşüm mesajının hemen altında kısa imar sorgusu (sonuç sorgu sayfasında açılır). */
export async function ZoningIntroBox() {
  const [districts, t, L] = await Promise.all([districtOptions(), getT(), getLocalizer()]);
  return (
    <div className="tone-navy mt-10 bg-raised p-5 text-fg md:mt-12 md:p-8">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="display text-2xl font-semibold leading-tight md:text-3xl">{t("Arsanızın imar durumunu sorgulayın")}</h2>
        <Link href={L(ZONING_PATH)} className="link-line text-[15px] text-stone-600">
          {t("Ada ve parselle alan, emsal, kat ve harita")}
        </Link>
      </div>
      <ZoningTeaserForm districts={districts} path={L(ZONING_PATH)} />
    </div>
  );
}

/** Kentsel Dönüşüm sayfası: sorgu ekranının kendisi (sonuç ve harita aynı sayfada). */
export async function ZoningSection() {
  const [districts, legal, t] = await Promise.all([districtOptions(), getLegalVersions(), getT()]);
  return (
    <section aria-labelledby="imar-sorgu" className="tone-navy bg-ground text-fg">
      <div className="container-x py-12 md:py-20">
        <p className="eyebrow text-gilt">{t("İstanbul · ücretsiz")}</p>
        <h2 id="imar-sorgu" className="display mt-4 max-w-3xl text-[2.2rem] font-semibold leading-[1.06] md:text-5xl">
          {t("Arsanızın imar durumu")}
        </h2>
        <p className="mt-5 mb-8 max-w-2xl text-lg leading-relaxed text-stone-600">
          {t("Ada ve parsel numarasıyla parselinizi haritada sınırlarıyla görün; alan, emsal, kat adedi ve plan kararını öğrenin.")}
        </p>
        <ZoningLookup districts={districts} legal={legal} />
      </div>
    </section>
  );
}
