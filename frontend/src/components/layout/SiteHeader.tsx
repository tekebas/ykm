import Link from "next/link";

import { BRAND_LOGO, withBase } from "@/lib/site";

import { MobileMenu } from "./MobileMenu";

const NAV = [
  { href: "/projeler/", label: "Projeler" },
  { href: "/kentsel-donusum/", label: "Kentsel Dönüşüm" },
  { href: "/hakkimizda/", label: "Hakkımızda" },
  { href: "/sss/", label: "SSS" },
  { href: "/iletisim/", label: "İletişim" },
];

/**
 * Masaüstü ve mobil menü aynı öğeler (12/2026). Devlet Destekleri ve hesaplama araçları footer'dan ve
 * Kentsel Dönüşüm sayfasından bağlı.
 *
 * Koyu lacivert üst bar. Mobil menü <details> (JS'siz de açılır), bkz. MobileMenu.
 */
export function SiteHeader({ brand }: { brand: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-night text-fg">
      <div className="container-x flex h-20 items-center justify-between gap-6">
        <Link href="/" className="shrink-0" aria-label={`${brand} ana sayfa`}>
          {/* K monogramı + KANCA / İNŞAAT (vektör, sabit boyut: CLS yok) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase(BRAND_LOGO.onDark)} alt={brand} width={176} height={50} className="h-[50px] w-auto" />
        </Link>
        <nav aria-label="Ana menü" className="hidden items-center gap-8 whitespace-nowrap xl:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="py-3 text-[15px] font-medium uppercase tracking-[0.14em] text-stone-700 transition-colors hover:text-gilt">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/teklif-al/" className="btn btn-outline-light hidden whitespace-nowrap !min-h-0 !px-5 !py-3 sm:inline-flex">
            Ön analiz talep et
          </Link>
          <MobileMenu nav={NAV} />
        </div>
      </div>
    </header>
  );
}
