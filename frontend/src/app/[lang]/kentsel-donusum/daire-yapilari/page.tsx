import type { Metadata } from "next";
import Link from "next/link";

import { JsonLd } from "@/components/JsonLd";
import { Crumbs, KbFooterCta, KdSubnav } from "@/components/kb/KbChrome";
import { getAlternates, getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { getSiteInfo } from "@/lib/cms";
import { webPageLd } from "@/lib/jsonld";
import { apartmentSpec } from "@/lib/kb/apartment-spec";
import { staticMetadata } from "@/lib/seo";

const PATH = "/kentsel-donusum/daire-yapilari/";
const TITLE = "Daire Yapılarımız: Dairelerimizi Nasıl Yapıyoruz?";
const DESCRIPTION =
  "Kanca İnşaat dairelerini yaparken neler kullanıyor: C35 hazır beton, taşyünü dış cephe yalıtımı, ısı camlı PVC doğrama, sessiz boru tesisat. Detaylar proje mimarisine göre değişir.";

export async function generateMetadata(): Promise<Metadata> {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  return staticMetadata(await getSiteInfo(lang), { title: t(TITLE), description: t(DESCRIPTION), path: L(PATH), markdown: true, lang, alternates: await getAlternates(PATH) });
}

export default async function Page() {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const spec = apartmentSpec(lang);
  const groups = spec.groups;
  return (
    <>
      <KdSubnav current={PATH} />
      <Crumbs items={[{ name: t("Kentsel Dönüşüm"), path: "/kentsel-donusum/" }, { name: spec.title, path: PATH }]} />
      <header className="container-x pb-10 pt-6 md:pb-14 md:pt-10">
        <p className="eyebrow text-gilt">{t("Dairelerimizi yaparken")}</p>
        <h1 className="display mt-4 max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl">{spec.title}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-700 md:text-xl">{spec.intro}</p>
        <dl className="mt-10 grid grid-cols-2 gap-px border border-white/15 bg-white/15 lg:grid-cols-4">
          {spec.highlights.map((h) => (
            <div key={h.label} className="flex flex-col bg-raised p-5 md:p-7">
              <dt className="order-2 mt-2 text-[15px] leading-snug text-stone-600 md:text-base">{h.label}</dt>
              <dd className="display order-1 text-[2.6rem] leading-none text-gilt md:text-6xl">{h.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      {/* Bölüm çapaları: uzun sayfada hızlı geçiş (parametre yok) */}
      <nav aria-label={t("Sayfa bölümleri")} className="sticky top-20 z-30 border-y border-white/10 bg-ground/95 backdrop-blur">
        <ul className="container-x flex gap-1 overflow-x-auto py-1.5 [scrollbar-width:none]">
          {groups.map((g) => (
            <li key={g.key} className="shrink-0">
              <a href={`#${g.key}`} className="flex min-h-11 items-center whitespace-nowrap px-3 text-base text-stone-700 hover:text-gilt">
                {g.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="container-x grid gap-5 py-10 md:py-16 lg:grid-cols-2 lg:gap-6">
        {groups.map((g, i) => (
          <section key={g.key} id={g.key} aria-labelledby={`${g.key}-baslik`} className="scroll-mt-36 border border-white/15 bg-raised p-6 md:p-9">
            <p className="eyebrow text-stone-500">{String(i + 1).padStart(2, "0")}</p>
            <h2 id={`${g.key}-baslik`} className="display mt-2 text-[2rem] leading-tight md:text-[2.5rem]">{g.title}</h2>
            <p className="mt-2 text-[17px] leading-relaxed text-gilt">{g.summary}</p>
            <dl className="mt-5 border-t hairline">
              {g.rows.map(([k, v]) => (
                <div key={k} className="grid gap-1 border-b hairline py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-5">
                  <dt className="text-[15px] font-medium uppercase tracking-[0.08em] text-stone-500">{k}</dt>
                  <dd className="text-[17px] leading-snug text-fg md:text-lg">{v}</dd>
                </div>
              ))}
            </dl>
            {g.note ? <p className="mt-4 text-[15px] leading-relaxed text-stone-500">{g.note}</p> : null}
          </section>
        ))}
      </div>

      <section className="container-x pb-14 md:pb-20">
        <div role="note" className="border-s-2 border-gilt bg-raised px-6 py-5 text-[17px] leading-relaxed text-stone-700">
          <b className="font-medium text-fg">{t("Detaylar projeye göre değişir.")}</b>{" "}
          {t(
            "Bu sayfada dairelerimizi yaparken kullandığımız malzeme ve uygulamaları anlattık. Ölçüler, markalar ve detaylar her binanın mimarisine, statik ve tesisat projelerine göre değişkenlik gösterir; binanız için geçerli olan, kat malikleriyle imzalanan sözleşmede yazanlardır.",
          )}{" "}
          <Link href={L("/kentsel-donusum/bilgi-bankasi/muteahhit-sozlesmesinde-dikkat-edilecekler/")} className="text-accent underline underline-offset-4">
            {t("Sözleşmede nelere bakmanız gerektiğini bilgi bankasında anlattık.")}
          </Link>
        </div>
      </section>
      <KbFooterCta />
      <JsonLd data={webPageLd({ type: "WebPage", name: t(TITLE), description: t(DESCRIPTION), path: L(PATH), dateModified: spec.updated, lang })} />
    </>
  );
}
