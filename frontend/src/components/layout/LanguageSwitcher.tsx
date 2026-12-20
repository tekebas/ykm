"use client";

import { useMemo, useSyncExternalStore } from "react";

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
export function LanguageSwitcher({ variant = "bar" }: { variant?: "bar" | "menu" }) {
  const lang = useLang();
  const t = useT();
  const raw = useSyncExternalStore(subscribeHead, readAlternates, () => "");
  const targets = useMemo(() => (raw ? (JSON.parse(raw) as Partial<Record<Lang, string>>) : {}), [raw]);

  const items = LANGS.map((l) => ({ l, href: targets[l] ?? `${langPrefix(l)}/` }));
  if (variant === "menu") {
    return (
      <nav aria-label={t("Dil seçimi")} className="mt-8 flex gap-3">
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
    <nav aria-label={t("Dil seçimi")} className="flex items-center">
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
