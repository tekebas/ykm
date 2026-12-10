import Image from "next/image";
import Link from "next/link";

import { BRAND_LOGO, withBase } from "@/lib/site";

const NAV = [
  { href: "/kentsel-donusum/", label: "Kentsel Dönüşüm" },
  { href: "/projeler/", label: "Projeler" },
  { href: "/kentsel-donusum/istanbul/", label: "İlçe Rehberleri" },
  { href: "/hakkimizda/", label: "Hakkımızda" },
  { href: "/sss/", label: "SSS" },
  { href: "/iletisim/", label: "İletişim" },
];

export function SiteHeader({ brand }: { brand: string }) {
  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
        <Link href="/" className="shrink-0" aria-label={`${brand} ana sayfa`}>
          {/* Sabit boyut: CLS yok; LCP adayı değil (küçük), bu yüzden priority yerine eager yeterli */}
          <Image src={withBase(BRAND_LOGO.dark)} alt={brand} width={115} height={48} loading="eager" className="h-10 w-auto md:h-12" />
        </Link>
        <nav aria-label="Ana menü" className="hidden gap-5 text-sm text-stone-700 md:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="hover:text-brand">
              {n.label}
            </Link>
          ))}
        </nav>
        <Link href="/teklif-al/" className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
          Ücretsiz ön analiz
        </Link>
      </div>
    </header>
  );
}
