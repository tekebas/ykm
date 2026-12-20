"use client";

import { useT } from "@/i18n/client";

import { openAssistant, SUGGESTIONS, useAssistantMode } from "./Assistant";

/**
 * Her sayfanın sonunda (alt bilginin üstünde) asistan bandı: rakip sitelerdeki "sorunuz mu var" bölümü.
 * Asistan kapalıysa görünmez. Öneri sorusuna basınca panel açılır ve soru gönderilir (onay verilmişse).
 */
export function AssistantBand() {
  const mode = useAssistantMode();
  const t = useT();
  if (!mode) return null;
  return (
    <section className="bg-night ai-grid border-t border-[var(--neon-cyan)]/25" aria-labelledby="asistan-bandi">
      <div className="container-x grid gap-8 py-12 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-14 md:py-16">
        <div>
          <p className="eyebrow ai-glow flex items-center gap-3">
            <span className="ai-orb h-3.5 w-3.5" aria-hidden="true" />
            {mode === "ai" ? t("Yapay zekâ asistanı · 7/24") : t("Kanca akıllı asistan · 7/24")}
          </p>
          <h2 id="asistan-bandi" className="mt-3 font-serif text-[2rem] font-semibold leading-[1.1] md:text-[2.75rem]">
            {t("Kentsel dönüşümle ilgili sorunuz mu var?")}
          </h2>
          <p className="mt-4 max-w-xl text-stone-700">
            {t("Sorunuzu yazın, bilgi bankamızdaki, devlet destekleri ve projeler sayfalarımızdaki yanıtı hemen getirelim. Binanıza özel değerlendirmeyi ekibimiz yapar.")}
          </p>
          <button type="button" onClick={() => openAssistant()} className="btn ai-neon mt-7">
            {t("Asistana sorun")} <span className="dir-arrow inline-block" aria-hidden="true">→</span>
          </button>
        </div>
        <ul className="grid gap-2" aria-label={t("Örnek sorular")}>
          {SUGGESTIONS.map((q) => (
            <li key={q}>
              <button
                type="button"
                onClick={() => openAssistant(t(q))}
                className="flex min-h-12 w-full items-center justify-between gap-4 border border-[var(--neon-cyan)]/25 bg-surface/60 px-4 py-3 text-start text-fg backdrop-blur transition-[border-color,box-shadow] hover:border-[var(--neon-cyan)] hover:shadow-[0_0_18px_-6px_var(--neon-cyan)]"
              >
                <span>{t(q)}</span>
                <span aria-hidden="true" className="dir-arrow ai-glow">→</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
