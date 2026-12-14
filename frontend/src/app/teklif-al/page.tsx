import type { Metadata } from "next";

import { JsonLd } from "@/components/JsonLd";
import { QuoteWizard } from "@/components/wizard/QuoteWizard";
import { getLegalVersions, getSiteInfo } from "@/lib/cms";
import { breadcrumbLd, faqLd, serviceLd } from "@/lib/jsonld";
import { shareImage } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

const TITLE = "Kentsel Dönüşüm Teklifi ve Ücretsiz Ön Analiz";
const DESCRIPTION =
  "Binanız için kentsel dönüşüm ön analizi isteyin: kat karşılığı, anahtar teslim, riskli yapı tespiti ve kira desteği danışmanlığı.";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteInfo();
  const image = shareImage(site);
  return {
    title: TITLE,
    description: DESCRIPTION,
    // ?ilce=, ?talep=, utm_* parametreleri ne olursa olsun tek canonical. Sihirbaz adımları URL'ye
    // yazılmaz (history.state), teşekkür ekranı da aynı URL'de istemci tarafında gösterilir.
    alternates: { canonical: absoluteUrl("/teklif-al/") },
    openGraph: {
      type: "website",
      locale: "tr_TR",
      siteName: site.organization.brand_name,
      url: absoluteUrl("/teklif-al/"),
      title: `${TITLE} | ${site.organization.brand_name}`,
      description: DESCRIPTION,
      images: [image],
    },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}

// Görünür SSS ile birebir aynı içerik (FAQPage JSON-LD yalnız görünen içerikten)
// TODO: CMS'e taşınabilir; metinler hukuk onayından geçmeli.
const FAQ = [
  {
    question: "Ön analiz ücretli mi?",
    answer: "Hayır. Gönderdiğiniz bilgilerle ilk değerlendirme ücretsizdir; saha ziyareti gerekiyorsa ayrıca planlanır.",
  },
  {
    question: "Kat karşılığı için malik çoğunluğu gerekli mi?",
    answer: "6306 sayılı Kanun kapsamındaki riskli yapılarda kararlar hisseleri oranında salt çoğunlukla alınır. Durumunuz için ekibimiz bilgilendirme yapar.",
  },
];
const faqBlocks = [{ type: "faq", id: "teklif-faq", value: { items: FAQ.map((f) => ({ ...f, answer: `<p>${f.answer}</p>` })) } }];

export default async function QuotePage() {
  const [{ served_districts }, legal] = await Promise.all([getSiteInfo(), getLegalVersions()]);
  return (
    <div className="bg-sand">
      {/* Mobilde sıra: başlık → form → SSS (reklamdan gelen form ekranın altında kalmasın); lg'de SSS solda */}
      <div className="container-x grid gap-10 py-10 md:py-20 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-12">
        <div className="lg:col-span-4 lg:row-start-1">
          <p className="eyebrow text-brand">Ücretsiz · 5 adım · yaklaşık 3 dakika</p>
          <h1 className="display mt-5 text-[2.4rem] leading-[1.02] md:mt-6 md:text-6xl">Ücretsiz kentsel dönüşüm ön analizi</h1>
          <p className="mt-5 text-base font-light leading-relaxed text-stone-600 md:mt-6 md:text-lg">
            5 kısa adımda binanızı tanıyalım. Kişisel bilgilerinizi yalnız son adımda, onayınızla alıyoruz.
          </p>
        </div>
        {/* Sabit min. yükseklik: istemci adası hidrasyonunda CLS olmasın */}
        <div className="min-h-[560px] lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
          <QuoteWizard districts={served_districts} legal={legal} />
        </div>
        <section className="border-t hairline lg:col-span-4 lg:row-start-2">
          <h2 className="eyebrow pt-6 text-stone-600">Sık sorulan sorular</h2>
          {FAQ.map((f) => (
            <div key={f.question} className="border-b hairline py-6">
              <h3 className="display text-2xl">{f.question}</h3>
              <p className="mt-2 text-[15px] font-light leading-relaxed text-stone-600">{f.answer}</p>
            </div>
          ))}
        </section>
      </div>
      <JsonLd
        data={[
          faqLd(faqBlocks),
          serviceLd({ name: "Kentsel dönüşüm ön analizi", path: "/teklif-al/" }),
          breadcrumbLd([{ name: "Ana sayfa", path: "/" }, { name: "Teklif al", path: "/teklif-al/" }]),
        ]}
      />
    </div>
  );
}
