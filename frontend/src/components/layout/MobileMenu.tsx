"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { useT } from "@/i18n/client";

import { LanguageSwitcher } from "./LanguageSwitcher";

type NavItem = { href: string; label: string };

/**
 * Mobil menü. JS yüklenmeden de <details> ile açılır; JS gelince bağlantıya tıklayınca, sayfa
 * değişince, Escape'e basınca ve menü dışına dokununca kapanır.
 */
export function MobileMenu({ nav, quoteHref }: { nav: NavItem[]; quoteHref: string }) {
  const t = useT();
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pathname]);

  useEffect(() => {
    const close = () => {
      if (ref.current) ref.current.open = false;
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onPointer = (e: PointerEvent) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, []);

  const close = () => {
    if (ref.current) ref.current.open = false;
  };

  return (
    <details ref={ref} className="group relative xl:hidden">
      <summary className="flex h-12 w-12 cursor-pointer list-none items-center justify-center [&::-webkit-details-marker]:hidden" aria-label={t("Menüyü aç / kapat")}>
        <span className="relative block h-3.5 w-7" aria-hidden="true">
          <span className="absolute inset-x-0 top-0 h-0.5 bg-current transition group-open:top-1.5 group-open:rotate-45" />
          <span className="absolute inset-x-0 bottom-0 h-0.5 bg-current transition group-open:bottom-1.5 group-open:-rotate-45" />
        </span>
      </summary>
      <nav aria-label={t("Mobil menü")} className="fixed inset-x-0 top-20 max-h-[calc(100svh-5rem)] overflow-y-auto border-t border-white/10 bg-night px-6 pb-10 pt-6">
        <ul>
          {nav.map((n) => (
            <li key={n.href} className="border-b border-white/10">
              <Link href={n.href} onClick={close} className="display block py-5 text-[2rem] leading-tight">
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link href={quoteHref} onClick={close} className="btn btn-gilt mt-8 w-full justify-center">
          {t("Ücretsiz ön analiz")}
        </Link>
        <LanguageSwitcher variant="menu" />
      </nav>
    </details>
  );
}
