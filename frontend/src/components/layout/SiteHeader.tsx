import Link from "next/link";

import { BRAND_LOGO, withBase } from "@/lib/site";

const NAV = [
  { href: "/kentsel-donusum/", label: "Kentsel Dönüşüm" },
  { href: "/projeler/", label: "Projeler" },
  { href: "/kentsel-donusum/istanbul/", label: "İlçeler" },
  { href: "/hakkimizda/", label: "Hakkımızda" },
  { href: "/sss/", label: "SSS" },
  { href: "/iletisim/", label: "İletişim" },
];

/**
 * Koyu, ince üst bar (beyaz logo yalnız koyu zeminde kullanılabilir). JS yok: mobil menü <details> ile açılır.
 */
export function SiteHeader({ brand }: { brand: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-night text-[#ede7dc]">
      <div className="container-x flex h-20 items-center justify-between gap-6">
        <Link href="/" className="shrink-0" aria-label={`${brand} ana sayfa`}>
          {/* Vektör logo; sabit boyut: CLS yok */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase(BRAND_LOGO.onDark)} alt={brand} width={155} height={41} className="h-10 w-auto" />
        </Link>
        <nav aria-label="Ana menü" className="hidden items-center gap-9 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="eyebrow text-[#cfc6b6] transition-colors hover:text-gilt">
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/teklif-al/" className="btn btn-outline-light hidden !px-5 !py-3 sm:inline-flex">
            Ön analiz talep et
          </Link>
          <details className="group relative lg:hidden">
            <summary className="flex h-11 w-11 cursor-pointer list-none items-center justify-center [&::-webkit-details-marker]:hidden" aria-label="Menüyü aç">
              <span className="relative block h-3 w-6" aria-hidden="true">
                <span className="absolute inset-x-0 top-0 h-px bg-current transition group-open:top-1.5 group-open:rotate-45" />
                <span className="absolute inset-x-0 bottom-0 h-px bg-current transition group-open:bottom-1.5 group-open:-rotate-45" />
              </span>
            </summary>
            <nav aria-label="Mobil menü" className="fixed inset-x-0 top-20 border-t border-white/10 bg-night px-6 pb-10 pt-6">
              <ul>
                {NAV.map((n) => (
                  <li key={n.href} className="border-b border-white/10">
                    <Link href={n.href} className="display block py-4 text-3xl">
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href="/teklif-al/" className="btn btn-gilt mt-8 w-full justify-center">
                Ücretsiz ön analiz
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
