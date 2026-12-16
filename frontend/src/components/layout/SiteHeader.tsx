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
        <Link href="/" className="relative shrink-0" aria-label={`${brand} ana sayfa, YKM Grup`}>
          {/* Amblem + KANCA (vektör, sabit boyut: CLS yok). İNŞAAT ve YKM GRUP alt satırları KANCA genişliğine yayılır */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase("/brand/logo-header-on-dark.svg")} alt={brand} width={182} height={48} className="h-12 w-auto" />
          <span aria-hidden="true" className="absolute left-[31.7%] top-[70%] flex w-[67.8%] flex-col gap-[3px] font-sans text-[8px] font-medium leading-none">
            <Spread text="İNŞAAT" className="text-gilt" />
            <Spread text="YKM GRUP" className="text-[#cfc6b6]" />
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

/** Harfleri kapsayıcının tam genişliğine eşit aralıkla yayar (boşluk da bir aralık sayılır) */
function Spread({ text, className }: { text: string; className: string }) {
  return (
    <span className={`flex justify-between ${className}`}>
      {[...text].map((ch, i) => (
        <span key={i}>{ch === " " ? "\u00a0" : ch}</span>
      ))}
    </span>
  );
}
