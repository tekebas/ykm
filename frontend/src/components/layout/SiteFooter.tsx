import Link from "next/link";

import { BRAND_LOGO, displayPhone, withBase } from "@/lib/site";
import type { SiteInfo } from "@/lib/types";

export { displayPhone } from "@/lib/site";

export function SiteFooter({ site }: { site: SiteInfo }) {
  const o = site.organization;
  const districts = site.served_districts
    .filter((d) => !site.serves_all_istanbul || d.guide_path)
    .sort((a, b) => a.name.localeCompare(b.name, "tr"));
  return (
    <footer className="bg-night text-[#bdb3a2]">
      {/* Kapanış çağrısı: her sayfanın sonunda aynı tek eylem */}
      <div className="container-x">
      <div className="grid gap-10 border-b border-white/10 py-24 md:grid-cols-[1.4fr_1fr] md:items-end md:py-32">
        <p className="display text-5xl leading-[1.02] text-[#ede7dc] md:text-7xl">
          Binanız için <em className="text-gilt">ilk adım</em>, bir konuşma.
        </p>
        <div className="flex flex-col items-start gap-6 md:items-end">
          <p className="max-w-sm text-[15px] leading-relaxed md:text-right">
            Bina bilgilerinizi paylaşın; uygun dönüşüm modelini ve tahmini takvimi ücretsiz olarak çıkaralım.
          </p>
          <Link href="/teklif-al/" className="btn btn-gilt">
            Ücretsiz ön analiz <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
      </div>

      <div className="container-x grid gap-12 py-16 text-[14px] md:grid-cols-12">
        <div className="md:col-span-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase(BRAND_LOGO.onDark)} alt={o.brand_name} width={182} height={48} loading="lazy" className="h-12 w-auto" />
          <p className="mt-6 text-[#ede7dc]">{o.legal_name}</p>
          {o.address.street_address ? (
            <address className="mt-2 max-w-xs not-italic leading-relaxed">
              {o.address.street_address}, {o.address.district}/{o.address.city}
            </address>
          ) : null}
          {o.phone ? (
            <p className="mt-4">
              <a href={`tel:${o.phone}`} className="display text-2xl text-[#ede7dc] hover:text-gilt">
                {displayPhone(o.phone)}
              </a>
            </p>
          ) : null}
          {o.email ? <p className="mt-1"><a href={`mailto:${o.email}`} className="hover:text-gilt">{o.email}</a></p> : null}
        </div>

        {site.served_districts.length ? (
          <div className="md:col-span-5">
            <p className="eyebrow text-gilt">{site.serves_all_istanbul ? "İstanbul'un tüm ilçeleri" : "Hizmet bölgeleri"}</p>
            <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-3">
              {/* Hepsi hizmet bölgesindeyse yalnız yayında rehberi olan ilçeler listelenir */}
              {districts.map((d) => (
                <li key={d.slug}>
                  {d.guide_path ? <Link href={d.guide_path} prefetch={false} className="hover:text-gilt">{d.name}</Link> : d.name}
                </li>
              ))}
            </ul>
            {site.serves_all_istanbul ? (
              <Link href="/kentsel-donusum/istanbul/" className="link-line mt-6 text-[#ede7dc]">
                Tüm ilçe rehberleri
              </Link>
            ) : null}
          </div>
        ) : null}

        <div className="md:col-span-3">
          <p className="eyebrow text-gilt">Kurumsal</p>
          <ul className="mt-5 space-y-2">
            <li><Link href="/hakkimizda/" className="hover:text-gilt">Hakkımızda</Link></li>
            <li><Link href="/iletisim/" className="hover:text-gilt">İletişim</Link></li>
            <li><Link href="/kvkk/" prefetch={false} className="hover:text-gilt">KVKK Aydınlatma Metni</Link></li>
            <li><Link href="/gizlilik-politikasi/" prefetch={false} className="hover:text-gilt">Gizlilik Politikası</Link></li>
            <li><Link href="/cerez-politikasi/" prefetch={false} className="hover:text-gilt">Çerez Politikası</Link></li>
          </ul>
        </div>
      </div>
      <div className="container-x">
        <div className="flex flex-col justify-between gap-2 border-t border-white/10 py-6 text-[12px] text-[#8b8274] md:flex-row">
          <span>© {new Date().getFullYear()} {o.legal_name}</span>
          <span className="eyebrow !text-[10px]">Kentsel dönüşüm · İstanbul</span>
        </div>
      </div>
    </footer>
  );
}
