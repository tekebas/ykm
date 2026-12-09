import Link from "next/link";

import { displayPhone } from "@/components/layout/SiteFooter";
import { mapUrl } from "@/lib/jsonld";
import type { SiteInfo } from "@/lib/types";

const waLink = (e164: string) => `https://wa.me/${e164.replace(/\D/g, "")}`;

/**
 * İletişim bilgileri tek kaynaktan (Wagtail → Kurum bilgileri) gelir; sayfa metnine gömülmez.
 * Harita gömülmez (üçüncü taraf iframe = ağırlık + çerez/KVKK yükü); "Haritada aç" bağlantısı verilir.
 */
export function ContactDetails({ site }: { site: SiteInfo }) {
  const o = site.organization;
  const map = mapUrl(o);
  const locality = [o.address.district, o.address.city].filter(Boolean).join("/");
  return (
    <section aria-labelledby="iletisim-bilgileri" className="mx-auto max-w-6xl px-4 py-6">
      <h2 id="iletisim-bilgileri" className="sr-only">İletişim bilgileri</h2>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-stone-900 p-6 text-white md:row-span-2">
          <p className="text-sm font-semibold uppercase tracking-wide text-orange-300">En hızlı yol</p>
          <p className="mt-2 text-2xl font-bold">Ücretsiz ön analiz formu</p>
          <p className="mt-3 text-stone-300">
            5 kısa adımda binanızı tanıyalım. Talebiniz bir talep numarasıyla kaydedilir ve tercih ettiğiniz kanaldan size dönüş yapılır.
          </p>
          <Link href="/teklif-al/" className="mt-6 inline-flex rounded-md bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark">
            Ön analiz iste
          </Link>
        </div>

        {o.phone ? (
          <div className="rounded-2xl border border-stone-200 p-6">
            <p className="text-sm font-semibold text-stone-500">Telefon</p>
            <a href={`tel:${o.phone}`} className="mt-1 block text-2xl font-bold text-stone-900 hover:text-brand">
              {displayPhone(o.phone)}
            </a>
            {o.whatsapp ? (
              <a href={waLink(o.whatsapp)} rel="noopener" className="mt-2 inline-block text-sm text-brand underline">
                WhatsApp ile yazın
              </a>
            ) : null}
            {o.opening_hours ? <p className="mt-2 text-sm text-stone-600">Çalışma saatleri: {o.opening_hours}</p> : null}
          </div>
        ) : null}

        {o.address.street_address ? (
          <div className="rounded-2xl border border-stone-200 p-6">
            <p className="text-sm font-semibold text-stone-500">Merkez adres</p>
            <address className="mt-1 not-italic text-stone-900">
              {o.address.street_address}
              {locality ? <>, {locality}</> : null}
              {o.address.postal_code ? <> {o.address.postal_code}</> : null}
            </address>
            {map ? (
              <a href={map} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm text-brand underline">
                Haritada aç
              </a>
            ) : null}
          </div>
        ) : null}

        {o.email ? (
          <div className="rounded-2xl border border-stone-200 p-6">
            <p className="text-sm font-semibold text-stone-500">E-posta</p>
            <a href={`mailto:${o.email}`} className="mt-1 block font-semibold text-stone-900 hover:text-brand">{o.email}</a>
          </div>
        ) : null}

        <div className="rounded-2xl border border-stone-200 p-6 md:col-span-2">
          <p className="text-sm font-semibold text-stone-500">Hizmet bölgesi</p>
          <p className="mt-1 text-stone-900">İstanbul geneli</p>
          {site.served_districts.some((d) => d.guide_path) ? (
            <p className="mt-2 text-sm text-stone-600">
              İlçenize özel süreç bilgisi için{" "}
              <Link href="/kentsel-donusum/istanbul/" className="text-brand underline">ilçe rehberlerine</Link> göz atın.
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
