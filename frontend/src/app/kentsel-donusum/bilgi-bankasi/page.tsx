import type { Metadata } from "next";

import { JsonLd } from "@/components/JsonLd";
import { Crumbs, KbFooterCta, KdSubnav } from "@/components/kb/KbChrome";
import { KbExplorer } from "@/components/kb/KbExplorer";
import { getSiteInfo } from "@/lib/cms";
import { itemListLd } from "@/lib/jsonld";
import { categoryLabel, entryText, KB_BASE, KB_CATEGORIES, kbEntries, kbPath } from "@/lib/kb";
import { staticMetadata } from "@/lib/seo";

const PATH = `${KB_BASE}/`;
const TITLE = "Kentsel Dönüşüm Bilgi Bankası";
const DESCRIPTION =
  "Kentsel dönüşümde süreç adımları, riskli yapı tespiti, hak sahipleri, sözleşme, tahliye, kira yardımı ve kredi destekleri: resmî kaynaklara dayalı, aranabilir bilgi bankası.";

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
        <h1 className="display mt-4 max-w-4xl text-[2.6rem] leading-[1.02] md:text-7xl">{TITLE}</h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-700 md:text-xl">
          Malik, kiracı ve yöneticilerin en çok sorduğu konuları 6306 sayılı Kanun&apos;a ve Bakanlık duyurularına dayanarak
          yazdık. Her maddenin sonunda kaynakları ve son kontrol tarihini bulursunuz.
        </p>
      </header>
      <section className="container-x pb-16 md:pb-24" aria-label="Maddeler">
        <KbExplorer cards={cards} categories={KB_CATEGORIES.map((c) => ({ key: c.key, label: c.label }))} />
      </section>
      <KbFooterCta />
      <JsonLd data={itemListLd(TITLE, entries.map((e) => ({ name: e.title, path: kbPath(e.slug) })))} />
    </>
  );
}
