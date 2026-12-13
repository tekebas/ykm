import Link from "next/link";

import { CookieSettingsButton } from "@/components/analytics/Analytics";

import { BRAND_LOGO, displayPhone, withBase } from "@/lib/site";
import type { SiteInfo } from "@/lib/types";

export { displayPhone } from "@/lib/site";

const COLUMNS: { title: string; links: { href: string; label: string; prefetch?: boolean }[] }[] = [
  {
    title: "Keşfedin",
    links: [
      { href: "/projeler/", label: "Projelerimiz" },
      { href: "/kentsel-donusum/", label: "Kentsel dönüşüm" },
      { href: "/devlet-destekleri/", label: "Devlet destekleri" },
      { href: "/kentsel-donusum/#hesaplama", label: "Hesaplama araçları" },
      { href: "/kentsel-donusum/istanbul/", label: "İlçe rehberleri", prefetch: false },
      { href: "/sss/", label: "Sık sorulan sorular" },
    ],
  },
  {
    title: "Kurumsal",
    links: [
      { href: "/hakkimizda/", label: "Hakkımızda" },
      { href: "/iletisim/", label: "İletişim" },
      { href: "/teklif-al/", label: "Ücretsiz ön analiz" },
    ],
  },
];

const LEGAL = [
  { href: "/kvkk/", label: "KVKK" },
  { href: "/gizlilik-politikasi/", label: "Gizlilik" },
  { href: "/cerez-politikasi/", label: "Çerezler" },
];

/** Sade footer: kısa kapanış çağrısı, marka + iletişim, iki bağlantı sütunu, alt satırda yasal bağlantılar. */
export function SiteFooter({ site }: { site: SiteInfo }) {
  const o = site.organization;
  return (
    <footer className="bg-night text-[#bdb3a2]">
      {/* Kapanış çağrısı: her sayfanın sonunda aynı tek eylem */}
      <div className="container-x">
        <div className="flex flex-col items-center gap-6 border-b border-white/10 py-12 text-center md:flex-row md:items-center md:justify-between md:gap-8 md:py-20 md:text-left">
          <div>
            <p className="display text-[2rem] leading-[1.08] text-[#ede7dc] md:text-5xl">
              Binanız için ilk adımı <em className="text-gilt">bugün atın.</em>
            </p>
            <p className="mt-4 hidden max-w-lg text-[15px] font-light leading-relaxed md:block">
              Birkaç dakikalık formu doldurun, uzmanımız 2 iş günü içinde size dönsün.
            </p>
          </div>
          <Link href="/teklif-al/" className="btn btn-gilt shrink-0">
            Ücretsiz ön analiz <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      {/* Mobilde ortalı ve kısa: logo + iletişim, bağlantılar tek akışta; md'den itibaren sütunlar */}
      <div className="container-x grid gap-8 py-10 text-center text-[14px] md:grid-cols-12 md:gap-10 md:py-14 md:text-left">
        <div className="flex flex-col items-center md:col-span-6 md:items-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase(BRAND_LOGO.onDark)} alt={o.brand_name} width={182} height={48} loading="lazy" className="h-11 w-auto" />
          <p className="eyebrow mt-4 !text-[10px] text-[#8b8274]">Bir YKM Grup şirketidir</p>
          {o.address.street_address ? (
            <address className="mt-5 max-w-xs not-italic leading-relaxed md:mt-6">
              {o.address.street_address}, {o.address.district}/{o.address.city}
            </address>
          ) : null}
          <p className="mt-4 flex flex-wrap items-baseline justify-center gap-x-6 gap-y-1 md:justify-start">
            {o.phone ? (
              <a href={`tel:${o.phone}`} className="phone text-xl text-[#ede7dc] hover:text-gilt">
                {displayPhone(o.phone)}
              </a>
            ) : null}
            {o.email ? (
              <a href={`mailto:${o.email}`} className="hover:text-gilt">
                {o.email}
              </a>
            ) : null}
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="md:col-span-3">
            <p className="eyebrow hidden text-gilt md:block">{col.title}</p>
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 md:mt-5 md:block md:space-y-2">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} prefetch={l.prefetch} className="hover:text-gilt">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="container-x">
        <div className="flex flex-col items-center justify-between gap-3 border-t border-white/10 py-6 text-[12px] text-[#8b8274] md:flex-row">
          <span>
            © {new Date().getFullYear()} {o.legal_name}
          </span>
          <ul className="flex gap-6">
            {LEGAL.map((l) => (
              <li key={l.href}>
                <Link href={l.href} prefetch={false} className="hover:text-gilt">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <CookieSettingsButton />
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
