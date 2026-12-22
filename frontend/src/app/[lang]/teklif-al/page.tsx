import type { Metadata } from "next";

import { JsonLd } from "@/components/JsonLd";
import { QuoteWizard } from "@/components/wizard/QuoteWizard";
import { getAlternates, getLocalizer } from "@/i18n/paths";
import { getLang, getT } from "@/i18n/server";
import { getLegalVersions, getSiteInfo } from "@/lib/cms";
import { breadcrumbLd, faqLd, serviceLd } from "@/lib/jsonld";
import { staticMetadata } from "@/lib/seo";

export const revalidate = 3600;

const TITLE = "Kentsel Dönüşüm Teklifi ve Ücretsiz Ön Analiz";
const DESCRIPTION =
  "Binanız için kentsel dönüşüm ön analizi isteyin: kat karşılığı, anahtar teslim, riskli yapı tespiti ve kira desteği danışmanlığı.";

// ?ilce=, ?talep=, utm_* parametreleri ne olursa olsun tek canonical. Sihirbaz adımları URL'ye
// yazılmaz (history.state), teşekkür ekranı da aynı URL'de istemci tarafında gösterilir.
export async function generateMetadata(): Promise<Metadata> {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  return staticMetadata(await getSiteInfo(lang), { title: t(TITLE), description: t(DESCRIPTION), path: L("/teklif-al/"), lang, alternates: await getAlternates("/teklif-al/") });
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
const STEPS = ["Formu doldurun, talep numaranız e-postanıza gelsin.", "Ekibimiz sizi arayıp binanızı dinlesin.", "Ön analiziniz size özel bağlantıyla ulaşsın."];

export default async function QuotePage() {
  const [lang, t, L] = await Promise.all([getLang(), getT(), getLocalizer()]);
  const [{ served_districts }, legal] = await Promise.all([getSiteInfo(lang), getLegalVersions()]);
  const faq = FAQ.map((f) => ({ question: t(f.question), answer: t(f.answer) }));
  const faqBlocks = [{ type: "faq", id: "teklif-faq", value: { items: faq.map((f) => ({ ...f, answer: `<p>${f.answer}</p>` })) } }];
  return (
    <div data-quote-page="" className="tone-ivory bg-ground text-fg">
      {/* Mobilde sıra: başlık → form → SSS (reklamdan gelen form ekranın altında kalmasın); lg'de SSS solda */}
      <div className="container-x grid gap-8 py-10 md:py-16 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-10">
        <div className="lg:col-span-5 lg:row-start-1">
          <p className="eyebrow flex items-center gap-4 text-accent">
            <span className="h-px w-10 bg-current" aria-hidden="true" />
            {t("Ücretsiz · 2 adım · 1 dakika")}
          </p>
          <h1 className="display mt-5 text-[2.7rem] font-semibold leading-[0.98] md:mt-6 md:text-7xl">
            {t("Ücretsiz kentsel dönüşüm")} <em className="text-accent">{t("ön analizi")}</em>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-stone-600 md:mt-6">
            {t("Binanızın yerini ve iletişim bilgilerinizi bırakın, gerisini ekibimiz sizi arayarak öğrensin.")}
          </p>
          <ol className="mt-8 hidden space-y-4 lg:block">
            {STEPS.map((step, i) => (
              <li key={step} className="flex items-center gap-5 border-b hairline pb-4 text-[17px]">
                <span className="display text-4xl leading-none text-accent">{i + 1}</span>
                {t(step)}
              </li>
            ))}
          </ol>
        </div>
        {/* Sabit min. yükseklik: istemci adası hidrasyonunda CLS olmasın */}
        <div className="min-h-[520px] lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
          <QuoteWizard districts={served_districts} legal={legal} uploads={Boolean(process.env.UPLOAD_ORIGIN)} />
        </div>
        <section className="lg:col-span-5 lg:row-start-2">
          <h2 className="eyebrow text-stone-600">{t("Sık sorulan sorular")}</h2>
          {faq.map((f) => (
            <div key={f.question} className="border-b hairline py-5">
              <h3 className="display text-2xl font-semibold">{f.question}</h3>
              <p className="mt-2 text-[17px] leading-relaxed text-stone-600">{f.answer}</p>
            </div>
          ))}
        </section>
      </div>
      <JsonLd
        data={[
          faqLd(faqBlocks, lang),
          serviceLd({ lang, name: t("Kentsel dönüşüm ön analizi"), path: L("/teklif-al/") }),
          breadcrumbLd([
            { name: t("Ana sayfa"), path: L("/") },
            { name: t("Teklif al"), path: L("/teklif-al/") },
          ]),
        ]}
      />
    </div>
  );
}
