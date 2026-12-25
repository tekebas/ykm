import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { Crumbs, KdSubnav } from "@/components/kb/KbChrome";
import { ZoningLookup } from "@/components/zoning/ZoningLookup";
import { getAlternates, getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { getLegalVersions, getSiteInfo } from "@/lib/cms";
import { faqPairsLd, webAppLd } from "@/lib/jsonld";
import { staticMetadata } from "@/lib/seo";
import { ZONING_PUBLIC } from "@/lib/zoning";
import { ZONING_FAQ, ZONING_LEAD } from "@/lib/zoning/faq";
import { ZONING_PATH } from "@/lib/zoning/path";

export const revalidate = 3600;

const PATH = ZONING_PATH;
const TITLE = "Ada Parsel İmar Durumu Sorgulama (İstanbul)";
const DESCRIPTION =
  "İstanbul'da ada ve parsel numarasıyla ücretsiz imar durumu sorgulama: parsel sınırı haritada, tapu alanı, emsal (KAKS), TAKS, kat adedi ve plan kararı.";

export async function generateMetadata(): Promise<Metadata> {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  return staticMetadata(await getSiteInfo(lang), {
    title: t(TITLE),
    description: t(DESCRIPTION),
    path: L(PATH),
    markdown: ZONING_PUBLIC,
    noindex: !ZONING_PUBLIC,
    lang,
    alternates: await getAlternates(PATH),
  });
}

export default async function Page() {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const [site, legal] = await Promise.all([getSiteInfo(lang), getLegalVersions()]);
  // İlçe adı görünürde dile çevrilir; sorguya giden değer Türkçe slug'dır
  const districts = [...site.served_districts].map((d) => ({ name: t(d.name), slug: d.slug })).sort((a, b) => a.name.localeCompare(b.name, lang));
  const faq = ZONING_FAQ.map((f) => ({ q: t(f.q), a: t(f.a), link: f.link ? { href: L(f.link.href), label: t(f.link.label) } : undefined }));
  return (
    <>
      <KdSubnav current={PATH} />
      <Crumbs items={[{ name: t("Kentsel Dönüşüm"), path: "/kentsel-donusum/" }, { name: t("İmar durumu sorgulama"), path: PATH }]} />
      <header className="container-x pb-8 pt-6 md:pb-12 md:pt-10">
        <p className="eyebrow text-gilt">{t("Yalnız İstanbul")}</p>
        <h1 className="display mt-4 max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl">{t("Ada ve parsel ile imar durumu")}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-700 md:text-xl">
          {t(ZONING_LEAD)}
        </p>
      </header>
      <section className="container-x pb-16 md:pb-24">
        <ZoningLookup districts={districts} legal={legal} />
      </section>
      <section aria-labelledby="imar-sorular" className="container-x pb-16 md:pb-24">
        <div className="mx-auto max-w-3xl">
          <h2 id="imar-sorular" className="display text-[1.9rem] leading-tight md:text-[2.4rem]">
            {t("İmar durumu hakkında sık sorulanlar")}
          </h2>
          <div className="mt-5 border-t hairline">
            {faq.map((f) => (
              <details key={f.q} className="group border-b hairline">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 [&::-webkit-details-marker]:hidden">
                  <h3 className="text-xl font-medium leading-snug text-fg">{f.q}</h3>
                  <span className="relative block size-4 shrink-0 text-gilt" aria-hidden="true">
                    <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
                    <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-transform duration-300 group-open:scale-y-0" />
                  </span>
                </summary>
                <div className="pb-6 pe-10 text-lg leading-relaxed text-stone-700">
                  <p>{f.a}</p>
                  {f.link ? (
                    <Link href={f.link.href} className="link-line mt-3 text-gilt">
                      {f.link.label} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
                    </Link>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
          <Link href={L("/kentsel-donusum/hesaplama/")} className="link-line mt-6 text-gilt">
            {t("Arsanıza kaç daire sığar? Hesaplama araçları")} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
          </Link>
        </div>
      </section>
      {ZONING_PUBLIC ? (
        <JsonLd
          data={[
            webAppLd({
              lang,
              name: t(TITLE),
              description: t(DESCRIPTION),
              path: L(PATH),
              featureList: ["Parsel sınırı harita üzerinde", "Tapu alanı", "Emsal (KAKS) ve TAKS", "Kat adedi ve inşaat nizamı", "Plan kararı"].map((x) => t(x)),
            }),
            faqPairsLd(faq.map(({ q, a }) => ({ q, a })), lang),
          ]}
        />
      ) : null}
    </>
  );
}
