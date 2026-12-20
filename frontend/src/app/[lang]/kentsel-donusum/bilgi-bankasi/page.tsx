import type { Metadata } from "next";

import { JsonLd } from "@/components/JsonLd";
import { Crumbs, KbFooterCta, KdSubnav } from "@/components/kb/KbChrome";
import { KbExplorer } from "@/components/kb/KbExplorer";
import { getAlternates, getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { getSiteInfo } from "@/lib/cms";
import { faqPairsLd, itemListLd } from "@/lib/jsonld";
import { categoryLabel, entryText, KB_BASE, KB_CATEGORIES, kbEntries, kbPath, plain } from "@/lib/kb";
import { staticMetadata } from "@/lib/seo";

const PATH = `${KB_BASE}/`;
const TITLE = "Kentsel Dönüşüm Bilgi Bankası: Sorular ve Cevaplar";
const H1 = "Kentsel Dönüşüm Bilgi Bankası";
const INTRO =
  "İstanbul'un hangi ilçesinde olursanız olun kentsel dönüşümle ilgili sorularınızın cevabı burada: süreç, süreler, maliyet, daire paylaşımı, kiracılar, sözleşme, kira yardımı ve krediler. Her cevabı 6306 sayılı Kanun'a ve Bakanlık kaynaklarına dayanarak yazdık; kaynakları maddenin sonunda bulursunuz.";
const DESCRIPTION =
  "İstanbul'da kentsel dönüşüm nasıl yapılır, ne kadar sürer, para öder miyim, kaç metrekare daire alırım, kiracıya ne olur? Resmî kaynaklara dayalı soru-cevap bilgi bankası.";

export async function generateMetadata(): Promise<Metadata> {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  return staticMetadata(await getSiteInfo(lang), {
    title: t(TITLE),
    description: t(DESCRIPTION),
    path: L(PATH),
    lang,
    alternates: await getAlternates(PATH),
  });
}

export default async function Page() {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const entries = kbEntries(lang);
  const cards = entries.map((e) => ({
    slug: e.slug,
    title: e.title,
    summary: e.summary,
    category: e.category,
    categoryLabel: t(categoryLabel(e.category)),
    faqCount: e.faq.length,
    text: `${entryText(e)} ${e.tags.join(" ")}`,
  }));
  return (
    <>
      <KdSubnav current={PATH} />
      <Crumbs items={[{ name: t("Kentsel Dönüşüm"), path: "/kentsel-donusum/" }, { name: t("Bilgi bankası"), path: PATH }]} />
      <header className="container-x pb-8 pt-6 md:pb-12 md:pt-10">
        <p className="eyebrow text-gilt">{t("Bilgi deposu")}</p>
        <h1 className="display mt-4 max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl">{t(H1)}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-700 md:text-xl">
          {t(INTRO)}
        </p>
      </header>
      <section className="container-x pb-16 md:pb-24" aria-label={t("Maddeler")}>
        <KbExplorer cards={cards} categories={KB_CATEGORIES.map((c) => ({ key: c.key, label: t(c.label) }))} />
      </section>
      <KbFooterCta />
      <JsonLd
        data={[
          itemListLd(t(H1), entries.map((e) => ({ name: e.title, path: L(kbPath(e.slug)) })), lang),
          // Başlığı soru olan maddeler: kartta görünen soru + doğrudan cevap
          faqPairsLd(entries.filter((e) => /[?؟]$/.test(e.title.trim())).map((e) => ({ q: e.title, a: plain(e.summary) })), lang),
        ]}
      />
    </>
  );
}
