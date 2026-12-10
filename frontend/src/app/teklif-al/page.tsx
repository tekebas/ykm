import type { Metadata } from "next";

import { JsonLd } from "@/components/JsonLd";
import { QuoteWizard } from "@/components/wizard/QuoteWizard";
import { getLegalVersions, getSiteInfo } from "@/lib/cms";
import { breadcrumbLd, faqLd, serviceLd } from "@/lib/jsonld";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Kentsel Dönüşüm Teklifi ve Ücretsiz Ön Analiz",
  description:
    "Binanız için kentsel dönüşüm ön analizi isteyin: kat karşılığı, anahtar teslim, riskli yapı tespiti ve kira desteği danışmanlığı.",
  // ?ilce=, ?tur=, utm_* parametreleri ne olursa olsun tek canonical
  alternates: { canonical: absoluteUrl("/teklif-al/") },
};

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
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold md:text-4xl">Ücretsiz kentsel dönüşüm ön analizi</h1>
      <p className="mt-4 text-lg text-stone-700">
        5 kısa adımda binanızı tanıyalım. Kişisel bilgilerinizi yalnız son adımda, onayınızla alıyoruz.
      </p>
      {/* Sabit min. yükseklik: istemci adası hidrasyonunda CLS olmasın */}
      <div className="mt-8 min-h-[520px]">
        <QuoteWizard districts={served_districts} legal={legal} />
      </div>
      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-bold">Sık sorulan sorular</h2>
        {FAQ.map((f) => (
          <div key={f.question} className="mb-4">
            <h3 className="font-semibold">{f.question}</h3>
            <p className="text-stone-700">{f.answer}</p>
          </div>
        ))}
      </section>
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
