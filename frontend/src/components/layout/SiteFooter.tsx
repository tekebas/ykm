import Link from "next/link";

import { BRAND_LOGO, displayPhone, withBase } from "@/lib/site";
import type { SiteInfo } from "@/lib/types";

export { displayPhone } from "@/lib/site";

const COLUMNS: { title: string; links: { href: string; label: string; prefetch?: boolean }[] }[] = [
  {
    title: "Keşfedin",
    links: [
      { href: "/projeler/", label: "Projelerimiz" },
      { href: "/kentsel-donusum/", label: "Kentsel dönüşüm" },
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
        <div className="flex flex-col gap-8 border-b border-white/10 py-16 md:flex-row md:items-center md:justify-between md:py-20">
          <div>
            <p className="display text-4xl leading-[1.05] text-[#ede7dc] md:text-5xl">
              Binanız için ilk adımı <em className="text-gilt">bugün atın.</em>
            </p>
            <p className="mt-4 max-w-lg text-[15px] font-light leading-relaxed">
              Birkaç dakikalık formu doldurun, uzmanımız 2 iş günü içinde size dönsün.
            </p>
          </div>
          <Link href="/teklif-al/" className="btn btn-gilt shrink-0">
            Ücretsiz ön analiz <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      <div className="container-x grid gap-10 py-14 text-[14px] sm:grid-cols-2 md:grid-cols-12">
        <div className="sm:col-span-2 md:col-span-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase(BRAND_LOGO.onDark)} alt={o.brand_name} width={182} height={48} loading="lazy" className="h-11 w-auto" />
          <p className="eyebrow mt-4 !text-[10px] text-[#8b8274]">Bir YKM Grup şirketidir</p>
          {o.address.street_address ? (
            <address className="mt-6 max-w-xs not-italic leading-relaxed">
              {o.address.street_address}, {o.address.district}/{o.address.city}
            </address>
          ) : null}
          <p className="mt-4 flex flex-wrap items-baseline gap-x-6 gap-y-1">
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
            <p className="eyebrow text-gilt">{col.title}</p>
            <ul className="mt-5 space-y-2">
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
        <div className="flex flex-col justify-between gap-3 border-t border-white/10 py-6 text-[12px] text-[#8b8274] md:flex-row md:items-center">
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
          </ul>
        </div>
      </div>
    </footer>
  );
}
