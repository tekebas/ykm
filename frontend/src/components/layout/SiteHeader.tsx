import Link from "next/link";

import { BRAND_LOGO, withBase } from "@/lib/site";

import { MobileMenu } from "./MobileMenu";

const NAV = [
  { href: "/projeler/", label: "Projeler" },
  { href: "/kentsel-donusum/", label: "Kentsel Dönüşüm" },
  { href: "/devlet-destekleri/", label: "Devlet Destekleri", mobileOnly: true },
  { href: "/kentsel-donusum/#hesaplama", label: "Hesaplama" },
  { href: "/hakkimizda/", label: "Hakkımızda" },
  { href: "/sss/", label: "SSS" },
  { href: "/iletisim/", label: "İletişim" },
];

/**
 * Masaüstü menü 1280 px'te tek satıra sığmalı: "Devlet Destekleri" yalnız mobil menüde (masaüstünde
 * footer'da ve Hesaplama / Kentsel Dönüşüm sayfalarından bağlı).
 *
 * Koyu, ince üst bar (beyaz logo yalnız koyu zeminde kullanılabilir). Mobil menü <details> (JS'siz de açılır), bkz. MobileMenu.
 */
export function SiteHeader({ brand }: { brand: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-night text-[#ede7dc]">
      <div className="container-x flex h-20 items-center justify-between gap-6">
        <Link href="/" className="flex shrink-0 flex-col" aria-label={`${brand} ana sayfa, YKM Grup`}>
          {/* Vektör logo; sabit boyut: CLS yok */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase(BRAND_LOGO.onDark)} alt={brand} width={155} height={41} className="h-10 w-auto" />
          {/* Grup adı, logodaki yazının başladığı yerden hizalı (amblem genişliği ≈ %31) */}
          <span aria-hidden="true" className="eyebrow mt-0.5 pl-[31%] !text-[7px] !leading-none !tracking-[0.34em] text-gilt">
            YKM Grup
          </span>
        </Link>
        <nav aria-label="Ana menü" className="hidden items-center gap-9 whitespace-nowrap xl:flex">
          {NAV.filter((n) => !n.mobileOnly).map((n) => (
            <Link key={n.href} href={n.href} className="eyebrow text-[#cfc6b6] transition-colors hover:text-gilt">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/teklif-al/" className="btn btn-outline-light hidden whitespace-nowrap !px-5 !py-3 sm:inline-flex">
            Ön analiz talep et
          </Link>
          <MobileMenu nav={NAV} />
        </div>
      </div>
    </header>
  );
}
