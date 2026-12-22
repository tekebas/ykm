import Link from "next/link";

import { displayPhone } from "@/components/layout/SiteFooter";
import { getLocalizer } from "@/i18n/paths";
import { getT } from "@/i18n/server";
import { mapUrl } from "@/lib/jsonld";
import type { SiteInfo } from "@/lib/types";

const waLink = (e164: string) => `https://wa.me/${e164.replace(/\D/g, "")}`;

/**
 * İletişim bilgileri tek kaynaktan (Wagtail → Kurum bilgileri) gelir; sayfa metnine gömülmez.
 * Harita gömülmez (üçüncü taraf iframe = ağırlık + çerez/KVKK yükü); "Haritada aç" bağlantısı verilir.
 */
export async function ContactDetails({ site }: { site: SiteInfo }) {
  const [t, L] = await Promise.all([getT(), getLocalizer()]);
  const o = site.organization;
  const map = mapUrl(o);
  const locality = [o.address.district, o.address.city].filter(Boolean).join("/");
  return (
    <section aria-labelledby="iletisim-bilgileri" className="container-x pb-8">
      <h2 id="iletisim-bilgileri" className="sr-only">{t("İletişim bilgileri")}</h2>
      <div className="grid gap-px bg-fg/15 md:grid-cols-12">
        {/* Mobilde en sonda: iletişim sayfasına gelen önce telefon/adres/e-postayı görür */}
        <div className="order-last bg-night p-8 text-fg md:order-none md:col-span-5 md:row-span-2 md:p-12">
          <p className="eyebrow text-gilt">{t("En hızlı yol")}</p>
          <p className="display mt-6 text-4xl leading-tight md:text-5xl">{t("Ücretsiz ön analiz formu")}</p>
          <p className="mt-5 leading-relaxed text-stone-600">
            {t("2 kısa adımda binanızı tanıyalım. Talebiniz bir talep numarasıyla kaydedilir ve ekibimiz sizi arar.")}
          </p>
          <Link href={L("/teklif-al/")} className="btn btn-gilt mt-10">
            {t("Ön analiz iste")} <span className="dir-arrow" aria-hidden="true">→</span>
          </Link>
        </div>

        {o.phone ? (
          <div className="bg-ground p-8 md:col-span-7 md:p-12">
            <p className="eyebrow text-stone-500">{t("Telefon")}</p>
            <a href={`tel:${o.phone}`} className="phone mt-3 flex min-h-11 items-center text-3xl text-fg hover:text-accent md:text-4xl">
              {displayPhone(o.phone)}
            </a>
            {o.whatsapp ? (
              <a href={waLink(o.whatsapp)} rel="noopener" className="link-line mt-5 text-accent">
                {t("WhatsApp ile yazın")}
              </a>
            ) : null}
            {o.opening_hours ? <p className="mt-4 text-[15px] text-stone-600">{t("Çalışma saatleri:")} <span data-ltr>{o.opening_hours}</span></p> : null}
          </div>
        ) : null}

        {o.address.street_address ? (
          <div className="bg-ground p-8 md:col-span-4 md:p-12">
            <p className="eyebrow text-stone-500">{t("Merkez adres")}</p>
            <address className="mt-4 not-italic leading-relaxed text-fg">
              {o.address.street_address}
              {locality ? <>, {locality}</> : null}
              {o.address.postal_code ? <> {o.address.postal_code}</> : null}
            </address>
            {map ? (
              <a href={map} target="_blank" rel="noopener noreferrer" className="link-line mt-5 text-accent">
                {t("Haritada aç")}
              </a>
            ) : null}
          </div>
        ) : null}

        <div className="bg-ground p-8 md:col-span-3 md:p-12">
          <p className="eyebrow text-stone-500">{t("Hizmet bölgesi")}</p>
          <p className="display mt-4 text-3xl text-fg">{t("İstanbul geneli")}</p>
          {site.served_districts.some((d) => d.guide_path) ? (
            <Link href={L("/kentsel-donusum/istanbul/")} className="link-line mt-5 text-accent">{t("İlçe rehberleri")}</Link>
          ) : null}
        </div>

        {o.email ? (
          <div className="bg-ground p-8 md:col-span-12 md:p-12">
            <p className="eyebrow text-stone-500">{t("E-posta")}</p>
            <a href={`mailto:${o.email}`} className="display mt-3 flex min-h-11 items-center text-3xl text-fg hover:text-accent">{o.email}</a>
          </div>
        ) : null}
      </div>
    </section>
  );
}
