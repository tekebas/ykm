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
    <div data-quote-page="" className="tone-ivory bg-ground text-fg">
      {/* Mobilde sıra: başlık → form → SSS (reklamdan gelen form ekranın altında kalmasın); lg'de SSS solda */}
      <div className="container-x grid gap-8 py-10 md:py-16 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-10">
        <div className="lg:col-span-5 lg:row-start-1">
          <p className="eyebrow flex items-center gap-4 text-accent">
            <span className="h-px w-10 bg-current" aria-hidden="true" />
            Ücretsiz · 2 adım · 1 dakika
          </p>
          <h1 className="display mt-5 text-[2.7rem] font-semibold leading-[0.98] md:mt-6 md:text-7xl">
            Ücretsiz kentsel dönüşüm <em className="text-accent">ön analizi</em>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-stone-600 md:mt-6">
            Binanızın yerini ve iletişim bilgilerinizi bırakın, gerisini ekibimiz sizi arayarak öğrensin.
          </p>
          <ol className="mt-8 hidden space-y-4 lg:block">
            {["Formu doldurun, talep numaranız e-postanıza gelsin.", "Ekibimiz sizi arayıp binanızı dinlesin.", "Ön analiziniz size özel bağlantıyla ulaşsın."].map((t, i) => (
              <li key={t} className="flex items-center gap-5 border-b hairline pb-4 text-[17px]">
                <span className="display text-4xl leading-none text-accent">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>
        </div>
        {/* Sabit min. yükseklik: istemci adası hidrasyonunda CLS olmasın */}
        <div className="min-h-[520px] lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
          <QuoteWizard districts={served_districts} legal={legal} />
        </div>
        <section className="lg:col-span-5 lg:row-start-2">
          <h2 className="eyebrow text-stone-600">Sık sorulan sorular</h2>
          {FAQ.map((f) => (
            <div key={f.question} className="border-b hairline py-5">
              <h3 className="display text-2xl font-semibold">{f.question}</h3>
              <p className="mt-2 text-[17px] leading-relaxed text-stone-600">{f.answer}</p>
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
