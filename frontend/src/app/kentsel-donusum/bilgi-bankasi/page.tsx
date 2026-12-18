import type { Metadata } from "next";

import { JsonLd } from "@/components/JsonLd";
import { Crumbs, KbFooterCta, KdSubnav } from "@/components/kb/KbChrome";
import { KbExplorer } from "@/components/kb/KbExplorer";
import { getSiteInfo } from "@/lib/cms";
import { faqPairsLd, itemListLd } from "@/lib/jsonld";
import { categoryLabel, entryText, KB_BASE, KB_CATEGORIES, kbEntries, kbPath, plain } from "@/lib/kb";
import { staticMetadata } from "@/lib/seo";

const PATH = `${KB_BASE}/`;
const TITLE = "Kentsel Dönüşüm Bilgi Bankası: Sorular ve Cevaplar";
const H1 = "Kentsel Dönüşüm Bilgi Bankası";
const DESCRIPTION =
  "İstanbul'da kentsel dönüşüm nasıl yapılır, ne kadar sürer, para öder miyim, kaç metrekare daire alırım, kiracıya ne olur? Resmî kaynaklara dayalı soru-cevap bilgi bankası.";

export async function generateMetadata(): Promise<Metadata> {
  return staticMetadata(await getSiteInfo(), { title: TITLE, description: DESCRIPTION, path: PATH });
}

export default function Page() {
  const entries = kbEntries();
  const cards = entries.map((e) => ({
    slug: e.slug,
    title: e.title,
    summary: e.summary,
    category: e.category,
    categoryLabel: categoryLabel(e.category),
    faqCount: e.faq.length,
    text: `${entryText(e)} ${e.tags.join(" ")}`,
  }));
  return (
    <>
      <KdSubnav current={PATH} />
      <Crumbs items={[{ name: "Kentsel Dönüşüm", path: "/kentsel-donusum/" }, { name: "Bilgi bankası", path: PATH }]} />
      <header className="container-x pb-8 pt-6 md:pb-12 md:pt-10">
        <p className="eyebrow text-gilt">Bilgi deposu</p>
        <h1 className="display mt-4 max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl">{H1}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-700 md:text-xl">
          İstanbul&apos;un hangi ilçesinde olursanız olun kentsel dönüşümle ilgili sorularınızın cevabı burada: süreç, süreler,
          maliyet, daire paylaşımı, kiracılar, sözleşme, kira yardımı ve krediler. Her cevabı 6306 sayılı Kanun&apos;a ve Bakanlık
          kaynaklarına dayanarak yazdık; kaynakları maddenin sonunda bulursunuz.
        </p>
      </header>
      <section className="container-x pb-16 md:pb-24" aria-label="Maddeler">
        <KbExplorer cards={cards} categories={KB_CATEGORIES.map((c) => ({ key: c.key, label: c.label }))} />
      </section>
      <KbFooterCta />
      <JsonLd
        data={[
          itemListLd(H1, entries.map((e) => ({ name: e.title, path: kbPath(e.slug) }))),
          // Başlığı soru olan maddeler: kartta görünen soru + doğrudan cevap
          faqPairsLd(entries.filter((e) => e.title.trim().endsWith("?")).map((e) => ({ q: e.title, a: plain(e.summary) }))),
        ]}
      />
    </>
  );
}
