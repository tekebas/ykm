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
 * Dil seçici. Hedef adres sayfanın <head>'indeki hreflang bağlantılarından okunur (sunucu her sayfa için
 * yayındaki karşılıkları yazar); karşılığı olmayan dilde o dilin ana sayfasına gider. Tam sayfa geçişi
 * (<a>): dil değişince <html lang dir> ve yazı tipleri baştan yüklenir.
 */
export function LanguageSwitcher({ variant = "bar" }: { variant?: "bar" | "menu" | "compact" }) {
  const lang = useLang();
  const t = useT();
  const raw = useSyncExternalStore(subscribeHead, readAlternates, () => "");
  const targets = useMemo(() => (raw ? (JSON.parse(raw) as Partial<Record<Lang, string>>) : {}), [raw]);
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (variant !== "compact") return;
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
  }, [variant]);

  const items = LANGS.map((l) => ({ l, href: targets[l] ?? `${langPrefix(l)}/` }));
  if (variant === "compact") {
    // Mobil üst bar: her zaman görünen küre + etkin dil; dokununca tam dil adlarıyla liste açılır
    return (
      <details ref={ref} className="relative">
        <summary
          className="flex h-11 min-w-11 cursor-pointer list-none items-center justify-center gap-1 border border-white/25 px-2 text-[14px] font-medium uppercase text-fg [&::-webkit-details-marker]:hidden"
          aria-label={t("Dil seçimi")}
        >
          <Globe />
          <span aria-hidden="true">{LANG_META[lang].short}</span>
        </summary>
        <nav aria-label={t("Dil seçimi")} className="absolute end-0 top-full z-50 mt-2 w-44 border border-white/15 bg-night py-1 shadow-lg">
          {items.map(({ l, href }) => (
            <a
              key={l}
              href={href}
              hrefLang={l}
              lang={l}
              aria-current={l === lang ? "true" : undefined}
              className={`flex min-h-12 items-center justify-between gap-3 px-4 text-[17px] ${l === lang ? "text-gilt" : "text-fg hover:text-gilt"}`}
            >
              <span>{LANG_META[l].label}</span>
              <span aria-hidden="true" className="text-[14px] text-stone-500">{LANG_META[l].short}</span>
            </a>
          ))}
        </nav>
      </details>
    );
  }
  if (variant === "menu") {
    return (
      <nav aria-label={t("Dil seçimi")} className="mb-6 flex gap-3">
        {items.map(({ l, href }) => (
          <a
            key={l}
            href={href}
            hrefLang={l}
            lang={l}
            aria-current={l === lang ? "true" : undefined}
            className={`flex min-h-12 flex-1 items-center justify-center border text-base ${l === lang ? "border-gilt text-gilt" : "border-white/20 text-fg"}`}
          >
            {LANG_META[l].label}
          </a>
        ))}
      </nav>
    );
  }
  return (
    <nav aria-label={t("Dil seçimi")} className="flex items-center gap-0.5 border border-white/20 ps-2">
      <Globe />
      {items.map(({ l, href }) => (
        <a
          key={l}
          href={href}
          hrefLang={l}
          lang={l}
          title={LANG_META[l].label}
          aria-current={l === lang ? "true" : undefined}
          className={`flex h-11 min-w-11 items-center justify-center px-1.5 text-[14px] font-medium ${l === lang ? "text-gilt" : "text-fg hover:text-gilt"}`}
        >
          <span aria-hidden="true">{LANG_META[l].short}</span>
          <span className="sr-only">{LANG_META[l].label}</span>
        </a>
      ))}
    </nav>
  );
}

/** Dil simgesi (küre); evrensel olarak tanınır, metin rengini alır. */
function Globe() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" className="shrink-0">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9s1.3-6.4 3.8-9z" />
    </svg>
  );
}
