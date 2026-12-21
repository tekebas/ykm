"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";

import { useLang, useT } from "@/i18n/client";
import { LANG_META, LANGS, langPrefix, type Lang } from "@/i18n/config";

/** <head> değişince (istemci tarafı gezinmede hreflang bağlantıları yenilenir) yeniden okunur. */
function subscribeHead(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ["href"] });
  return () => obs.disconnect();
}

/** Sabit anlık görüntü için JSON metni döner (aynı içerik → aynı dize). */
function readAlternates(): string {
  const found: Partial<Record<Lang, string>> = {};
  document.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]').forEach((el) => {
    const code = el.getAttribute("hreflang");
    if (code && (LANGS as readonly string[]).includes(code)) {
      try {
        const u = new URL(el.href);
        found[code as Lang] = u.pathname + u.search;
      } catch {
        /* geçersiz adres yok sayılır */
      }
    }
  });
  return JSON.stringify(found);
}

/**
 * Dil seçici: üst barda küçük bir küre simgesi; dokununca/tıklayınca Türkçe, English, العربية listesi açılır
 * (site sahibi 2026-12-21: geniş çubuk sayfayı kaplıyordu). Hedef adres sayfanın <head>'indeki hreflang
 * bağlantılarından okunur; karşılığı olmayan dilde o dilin ana sayfasına gider. Tam sayfa geçişi (<a>):
 * dil değişince <html lang dir> ve yazı tipleri baştan yüklenir. JS'siz de <details> ile açılır.
 */
export function LanguageSwitcher() {
  const lang = useLang();
  const t = useT();
  const raw = useSyncExternalStore(subscribeHead, readAlternates, () => "");
  const targets = useMemo(() => (raw ? (JSON.parse(raw) as Partial<Record<Lang, string>>) : {}), [raw]);
  const ref = useRef<HTMLDetailsElement>(null);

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

  const items = LANGS.map((l) => ({ l, href: targets[l] ?? `${langPrefix(l)}/` }));
  return (
    <details ref={ref} className="relative">
      <summary
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center text-fg transition-colors hover:text-gilt [&::-webkit-details-marker]:hidden"
        aria-label={t("Dil seçimi")}
        title={LANG_META[lang].label}
      >
        <Globe />
      </summary>
      <nav aria-label={t("Dil seçimi")} className="absolute end-0 top-full z-50 mt-1 w-40 border border-white/15 bg-night py-1 shadow-lg">
        {items.map(({ l, href }) => (
          <a
            key={l}
            href={href}
            hrefLang={l}
            lang={l}
            aria-current={l === lang ? "true" : undefined}
            className={`flex min-h-11 items-center px-4 text-base ${l === lang ? "text-gilt" : "text-fg hover:text-gilt"}`}
          >
            {LANG_META[l].label}
          </a>
        ))}
      </nav>
    </details>
  );
}

/** Dil simgesi (küre); evrensel olarak tanınır, metin rengini alır. */
function Globe() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" className="shrink-0">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9s1.3-6.4 3.8-9z" />
    </svg>
  );
}
