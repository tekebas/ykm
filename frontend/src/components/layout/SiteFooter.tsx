import Link from "next/link";

import { CookieSettingsButton } from "@/components/analytics/Analytics";
import { getLocalizer } from "@/i18n/paths";
import { getT } from "@/i18n/server";

import { SUB_BRANDS } from "@/lib/brands";
import { BRAND_LOGO, CONTACT_EMAIL, displayPhone, withBase } from "@/lib/site";

import { KbFooterLinks } from "@/components/kb/KbChrome";

import { CopyEmail } from "./CopyEmail";
import type { SiteInfo } from "@/lib/types";

export { displayPhone } from "@/lib/site";

const COLUMNS: {
  title: string;
  links: { href: string; label: string; prefetch?: boolean }[];
}[] = [
  {
    title: "Keşfedin",
    links: [
      { href: "/projeler/", label: "Projelerimiz" },
      { href: "/kentsel-donusum/", label: "Kentsel dönüşüm" },
      { href: "/kentsel-donusum/bilgi-bankasi/", label: "Bilgi bankası" },
      { href: "/kentsel-donusum/daire-yapilari/", label: "Daire yapılarımız" },
      { href: "/devlet-destekleri/", label: "Devlet destekleri" },
      { href: "/kentsel-donusum/hesaplama/", label: "Hesaplama araçları" },
      { href: "/kentsel-donusum/imar-durumu/", label: "İmar durumu sorgulama" },
      {
        href: "/kentsel-donusum/istanbul/",
        label: "İlçe rehberleri",
        prefetch: false,
      },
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
export async function SiteFooter({ site }: { site: SiteInfo }) {
  const o = site.organization;
  const [t, L] = await Promise.all([getT(), getLocalizer()]);
  return (
    <footer className="bg-night text-stone-600">
      {/* Kapanış çağrısı: her sayfanın sonunda aynı tek eylem */}
      <div className="closing-cta tone-gold">
        <div className="container-x flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between md:gap-8 md:py-14">
          <div>
            <p className="eyebrow flex items-center gap-3 text-fg md:hidden">
              <span className="h-px w-8 bg-current" aria-hidden="true" />
              {t("Ücretsiz ön analiz")}
            </p>
            <p className="display mt-4 text-[2.1rem] font-semibold leading-[1.05] md:mt-0 md:text-6xl">
              {t("Binanız için ilk adımı")} <em>{t("bugün atın.")}</em>
            </p>
            <p className="mt-3 max-w-lg text-[17px] leading-relaxed text-stone-700 md:mt-4 md:text-lg">{t("Kısa formu doldurun, ekibimiz sizi arasın.")}</p>
          </div>
          <div className="flex flex-col gap-4 md:shrink-0 md:items-end">
            <Link href={L("/teklif-al/")} className="btn btn-gilt w-full justify-center md:w-auto">
              {t("Ücretsiz ön analiz")} <span className="dir-arrow" aria-hidden="true">→</span>
            </Link>
            {o.phone ? (
              <a href={`tel:${o.phone}`} className="py-2 text-center text-[17px] font-medium text-fg underline-offset-4 hover:underline md:hidden">
                {t("veya arayın:")} <span className="phone">{displayPhone(o.phone)}</span>
              </a>
            ) : null}
          </div>
        </div>
      </div>

      {/* Mobil sıra: logo + iletişim, bağlantılar. Geniş ekranda bilgi bankası şeridi üstte kalır. */}
      <div className="flex flex-col">
        {/* Bilgi bankası soru şeridi yalnız geniş ekranda; mobilde alt bilgi sade kalır ("Bilgi bankası" bağlantısı Keşfedin'de) */}
        <div className="hidden md:order-1 md:block">
          <KbFooterLinks />
        </div>

        {/* Mobilde sola hizalı net bloklar: logo + iletişim, iki bağlantı sütunu yan yana, markalar; md'den itibaren 12'li ızgara */}
        <div className="container-x order-1 grid grid-cols-2 gap-x-6 gap-y-9 py-10 text-[17px] md:order-2 md:grid-cols-12 md:gap-10 md:py-14">
          <div className="col-span-2 flex flex-col items-start md:col-span-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={withBase(BRAND_LOGO.onDark)} alt={o.brand_name} width={218} height={50} loading="lazy" className="h-[50px] w-auto" />
            {/* Mobilde adres ve telefon logonun hemen altında (Kanca İnşaat'ın iletişimi), markalar satırı onların ardından */}
            <p className="order-3 mt-6 w-full border-t border-white/10 pt-6 text-base text-stone-700 md:order-none md:mt-5 md:w-auto md:border-0 md:pt-0">
              <span className="eyebrow me-3 text-gilt">{t("Markalarımız")}</span>
              {SUB_BRANDS.map((b) => b.name).join(" · ")}
            </p>
            <div className="order-2 mt-6 md:order-none">
              {o.address.street_address ? (
                <address className="max-w-xs not-italic leading-relaxed">
                  {o.address.street_address}, {o.address.district}/{o.address.city}
                </address>
              ) : null}
              {o.phone ? (
                <a href={`tel:${o.phone}`} className="phone mt-3 inline-flex min-h-11 items-center text-xl text-fg hover:text-gilt">
                  {displayPhone(o.phone)}
                </a>
              ) : null}
            </div>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={t(col.title)} className="border-t border-white/10 pt-6 md:col-span-3 md:border-0 md:pt-0">
              <p className="eyebrow text-gilt">{t(col.title)}</p>
              <ul className="mt-3 md:mt-5 md:space-y-1">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={L(l.href)} prefetch={l.prefetch} className="inline-flex min-h-11 items-center leading-snug hover:text-gilt md:min-h-0 md:py-1.5">
                      {t(l.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="container-x">
        <div className="flex flex-col items-start justify-between gap-2 border-t border-white/10 py-6 text-[15px] text-stone-500 md:flex-row md:items-center">
          <span>
            © {new Date().getFullYear()} {o.legal_name}
          </span>
          <ul className="flex flex-wrap gap-x-6">
            {LEGAL.map((l) => (
              <li key={l.href}>
                <Link href={L(l.href)} prefetch={false} className="inline-flex min-h-11 items-center hover:text-gilt">
                  {t(l.label)}
                </Link>
              </li>
            ))}
            <li className="py-2.5">
              <CookieSettingsButton />
            </li>
          </ul>
        </div>
        {/* En alt satır: kurumsal e-posta (mailto + kopyala). Kural: CLAUDE.md */}
        <div className="flex justify-start border-t border-white/10 py-5 md:justify-center">
          <CopyEmail email={CONTACT_EMAIL} />
        </div>
      </div>
    </footer>
  );
}
