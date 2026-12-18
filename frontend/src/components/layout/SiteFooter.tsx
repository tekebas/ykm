import Link from "next/link";

import { CookieSettingsButton } from "@/components/analytics/Analytics";

import { BRAND_STATEMENT, SUB_BRANDS } from "@/lib/brands";
import { BRAND_LOGO, CONTACT_EMAIL, displayPhone, withBase } from "@/lib/site";

import { CopyEmail } from "./CopyEmail";
import type { SiteInfo } from "@/lib/types";

export { displayPhone } from "@/lib/site";

const COLUMNS: { title: string; links: { href: string; label: string; prefetch?: boolean }[] }[] = [
  {
    title: "Keşfedin",
    links: [
      { href: "/projeler/", label: "Projelerimiz" },
      { href: "/kentsel-donusum/", label: "Kentsel dönüşüm" },
      { href: "/kentsel-donusum/bilgi-bankasi/", label: "Bilgi bankası" },
      { href: "/kentsel-donusum/daire-yapilari/", label: "Daire yapılarımız" },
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

/** Footer: kapanış çağrısı, marka + markalarımız + iletişim, iki bağlantı sütunu, yasal bağlantılar; en alt satırda e-posta. */
export function SiteFooter({ site }: { site: SiteInfo }) {
  const o = site.organization;
  return (
    <footer className="bg-night text-stone-600">
      {/* Kapanış çağrısı: her sayfanın sonunda aynı tek eylem */}
      <div className="container-x">
        <div className="flex flex-col items-center gap-6 border-b border-white/10 py-12 text-center md:flex-row md:items-center md:justify-between md:gap-8 md:py-20 md:text-left">
          <div>
            <p className="display text-[2rem] leading-[1.08] text-fg md:text-5xl">
              Binanız için ilk adımı <em className="text-gilt">bugün atın.</em>
            </p>
            <p className="mt-4 hidden max-w-lg text-[17px] leading-relaxed md:block">
              Birkaç dakikalık formu doldurun, uzmanımız 2 iş günü içinde size dönsün.
            </p>
          </div>
          <Link href="/teklif-al/" className="btn btn-gilt shrink-0">
            Ücretsiz ön analiz <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>

      {/* Mobilde ortalı ve kısa: logo + iletişim, bağlantılar tek akışta; md'den itibaren sütunlar */}
      <div className="container-x grid gap-8 py-10 text-center text-[17px] md:grid-cols-12 md:gap-10 md:py-14 md:text-left">
        <div className="flex flex-col items-center md:col-span-6 md:items-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase(BRAND_LOGO.onDark)} alt={o.brand_name} width={176} height={50} loading="lazy" className="h-[50px] w-auto" />
          <p className="mt-5 text-base text-stone-700">
            <span className="eyebrow mr-3 text-gilt">Markalarımız</span>
            {SUB_BRANDS.map((b) => b.name).join(" · ")}
          </p>
          <p className="mt-1 text-[15px] text-stone-500">{BRAND_STATEMENT}</p>
          {o.address.street_address ? (
            <address className="mt-5 max-w-xs not-italic leading-relaxed md:mt-6">
              {o.address.street_address}, {o.address.district}/{o.address.city}
            </address>
          ) : null}
          <p className="mt-4 flex flex-wrap items-baseline justify-center gap-x-6 gap-y-1 md:justify-start">
            {o.phone ? (
              <a href={`tel:${o.phone}`} className="phone text-xl text-fg hover:text-gilt">
                {displayPhone(o.phone)}
              </a>
            ) : null}
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title} className="md:col-span-3">
            <p className="eyebrow hidden text-gilt md:block">{col.title}</p>
            <ul className="flex flex-wrap justify-center gap-x-6 gap-y-1 md:mt-5 md:block md:space-y-1">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} prefetch={l.prefetch} className="inline-block py-2 hover:text-gilt md:py-1.5">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="container-x">
        <div className="flex flex-col items-center justify-between gap-2 border-t border-white/10 py-6 text-[15px] text-stone-500 md:flex-row">
          <span>
            © {new Date().getFullYear()} {o.legal_name}
          </span>
          <ul className="flex flex-wrap justify-center gap-x-6">
            {LEGAL.map((l) => (
              <li key={l.href}>
                <Link href={l.href} prefetch={false} className="inline-block py-2.5 hover:text-gilt">
                  {l.label}
                </Link>
              </li>
            ))}
            <li className="py-2.5">
              <CookieSettingsButton />
            </li>
          </ul>
        </div>
        {/* En alt satır: kurumsal e-posta (mailto + kopyala). Kural: CLAUDE.md */}
        <div className="flex justify-center border-t border-white/10 py-5">
          <CopyEmail email={CONTACT_EMAIL} />
        </div>
      </div>
    </footer>
  );
}
