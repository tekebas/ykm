import Link from "next/link";

import { LOGO_TAGLINE } from "@/lib/brands";
import { BRAND_LOGO, withBase } from "@/lib/site";

import { HeaderShell } from "./HeaderShell";
import { MobileMenu } from "./MobileMenu";

const NAV = [
  { href: "/projeler/", label: "Projeler" },
  { href: "/kentsel-donusum/", label: "Kentsel Dönüşüm" },
  { href: "/kentsel-donusum/imar-durumu/", label: "İmar Sorgu" },
  { href: "/hakkimizda/", label: "Hakkımızda" },
  { href: "/sss/", label: "SSS" },
  { href: "/iletisim/", label: "İletişim" },
];

/**
 * Masaüstü ve mobil menü aynı öğeler (12/2026). Devlet Destekleri ve hesaplama araçları footer'dan ve
 * Kentsel Dönüşüm sayfasından bağlı.
 *
 * Lacivert üst bar; fotoğraflı açılışın üstünde saydam başlar (HeaderShell + globals.css .site-header). Mobil menü <details> (JS'siz de açılır), bkz. MobileMenu.
 */
export function SiteHeader({ brand }: { brand: string }) {
  return (
    <HeaderShell>
      <div className="container-x flex h-20 items-center justify-between gap-6">
        <Link href="/" className="flex shrink-0 flex-col items-start" aria-label={`${brand} ana sayfa`}>
          {/* K monogramı + KANCA / İNŞAAT (vektör, sabit boyut: CLS yok) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase(BRAND_LOGO.onDark)} alt={brand} width={218} height={50} className="h-[50px] w-auto" />
          {/* Logonun altındaki kuruluş satırı, tek satır. Mobilde 12px (beğenildi); masaüstünde küçük kaldığı için md'den itibaren 16px (site sahibi 2026-12-19) */}
          <span className="mt-0.5 whitespace-nowrap text-xs font-medium leading-4 tracking-[0.045em] text-gilt md:text-base md:leading-5 md:tracking-[0.02em]">{LOGO_TAGLINE}</span>
        </Link>
        <nav aria-label="Ana menü" className="hidden items-center gap-6 whitespace-nowrap xl:flex 2xl:gap-8">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="link-nav py-3 text-[15px] font-medium uppercase tracking-[0.08em] text-fg transition-colors hover:text-gilt">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/teklif-al/" className="btn btn-gilt hidden whitespace-nowrap !min-h-0 !px-5 !py-3 sm:inline-flex">
            Ön analiz talep et
          </Link>
          <MobileMenu nav={NAV} />
        </div>
      </div>
    </HeaderShell>
  );
}
