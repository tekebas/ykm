import type { Metadata } from "next";
import Link from "next/link";

import { Calculators } from "@/components/calculators/Calculators";
import { JsonLd } from "@/components/JsonLd";
import { getSiteInfo } from "@/lib/cms";
import { breadcrumbLd, faqLd } from "@/lib/jsonld";
import { shareImage } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

const TITLE = "Kentsel Dönüşüm Hesaplama Araçları";
const DESCRIPTION =
  "Emsal ve daire kapasitesi, kat karşılığı paylaşım, inşaat maliyeti ve devlet destekleri (Yarısı Bizden, kira yardımı) için ücretsiz ön hesaplama.";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteInfo();
  const image = shareImage(site);
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: absoluteUrl("/hesaplama/") },
    openGraph: {
      type: "website",
      locale: "tr_TR",
      siteName: site.organization.brand_name,
      url: absoluteUrl("/hesaplama/"),
      title: `${TITLE} | ${site.organization.brand_name}`,
      description: DESCRIPTION,
      images: [image],
    },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}

// Görünür SSS ile birebir aynı (FAQPage JSON-LD yalnız görünen içerikten)
const FAQ = [
  {
    question: "Bu hesaplamalar bağlayıcı mı?",
    answer:
      "Hayır. Sonuçlar girdiğiniz değerlere dayanan tahminlerdir; kesin kapasite imar durumu ve mimari projeyle, kesin maliyet keşif ve teklifle belirlenir.",
  },
  {
    question: "Girdiğim bilgiler kaydediliyor mu?",
    answer: "Hayır. Hesaplama tamamen tarayıcınızda yapılır; değerler bize veya başka bir yere gönderilmez.",
  },
  {
    question: "Sonucu nasıl saklarım?",
    answer: "\"Yazdır / PDF kaydet\" düğmesiyle sayfayı yazdırabilir ya da yazdırma penceresinde PDF olarak kaydedebilirsiniz.",
  },
];
const faqBlocks = [{ type: "faq", id: "hesaplama-faq", value: { items: FAQ.map((f) => ({ ...f, answer: `<p>${f.answer}</p>` })) } }];

export default function CalculatorPage() {
  return (
    <div className="bg-paper">
      <div className="container-x pb-16 pt-12 md:pb-24 md:pt-16">
        <p className="eyebrow text-brand">Ücretsiz · kayıt gerektirmez</p>
        <h1 className="display mt-5 max-w-4xl text-[2.6rem] leading-[1.02] md:text-6xl">Kentsel dönüşüm hesaplama araçları</h1>
        <p className="mt-5 max-w-2xl text-[16px] font-light leading-relaxed text-stone-600 md:text-lg">
          Binanız için kaç daire çıkabileceğini, kat karşılığında size ne kalacağını, yaklaşık yapım maliyetini ve
          alabileceğiniz devlet desteğini birkaç değerle hesaplayın. Sonuçlar tahminidir; kesin değerlendirme için{" "}
          <Link href="/teklif-al/" className="text-brand underline underline-offset-4">
            ücretsiz ön analiz
          </Link>{" "}
          isteyebilirsiniz.
        </p>
        <p className="mt-3 hidden text-sm text-stone-500 print:block">{absoluteUrl("/hesaplama/")} · Kanca İnşaat</p>

        <div className="mt-10">
          <Calculators />
        </div>

        <section aria-labelledby="hesaplama-sss" className="mt-6 border-t hairline pt-12 print:hidden">
          <h2 id="hesaplama-sss" className="display text-3xl md:text-4xl">
            Sık sorulan sorular
          </h2>
          <div className="mt-6 max-w-3xl">
            {FAQ.map((f) => (
              <div key={f.question} className="border-b hairline py-5">
                <h3 className="display text-xl md:text-2xl">{f.question}</h3>
                <p className="mt-2 text-[15px] font-light leading-relaxed text-stone-600">{f.answer}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-14 flex flex-col items-start gap-5 bg-sand p-8 md:flex-row md:items-center md:justify-between md:p-10 print:hidden">
          <p className="display text-2xl leading-snug md:text-3xl">Rakamları binanıza göre birlikte netleştirelim.</p>
          <Link href="/teklif-al/" className="btn btn-ink shrink-0">
            Ücretsiz ön analiz al <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
      <JsonLd
        data={[
          faqLd(faqBlocks),
          breadcrumbLd([
            { name: "Ana sayfa", path: "/" },
            { name: "Hesaplama araçları", path: "/hesaplama/" },
          ]),
        ]}
      />
    </div>
  );
}
