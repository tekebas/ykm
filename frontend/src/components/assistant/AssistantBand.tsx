"use client";

import { openAssistant, SUGGESTIONS, useAssistantMode } from "./Assistant";

/**
 * Her sayfanın sonunda (alt bilginin üstünde) asistan bandı: rakip sitelerdeki "sorunuz mu var" bölümü.
 * Asistan kapalıysa görünmez. Öneri sorusuna basınca panel açılır ve soru gönderilir (onay verilmişse).
 */
export function AssistantBand() {
  const mode = useAssistantMode();
  if (!mode) return null;
  return (
    <section className="bg-raised border-t hairline" aria-labelledby="asistan-bandi">
      <div className="container-x grid gap-8 py-12 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-14 md:py-16">
        <div>
          <p className="eyebrow text-gilt">{mode === "ai" ? "Yapay zekâ asistanı" : "Soru-cevap asistanı"}</p>
          <h2 id="asistan-bandi" className="mt-3 font-serif text-[2rem] font-semibold leading-[1.1] md:text-[2.75rem]">
            Kentsel dönüşümle ilgili sorunuz mu var?
          </h2>
          <p className="mt-4 max-w-xl text-stone-700">
            Sorunuzu yazın, bilgi bankamızdaki, devlet destekleri ve projeler sayfalarımızdaki yanıtı hemen getirelim. Binanıza özel değerlendirmeyi ekibimiz yapar.
          </p>
          <button type="button" onClick={() => openAssistant()} className="btn btn-gilt mt-7">
            Asistana sorun <span aria-hidden="true">→</span>
          </button>
        </div>
        <ul className="grid gap-2" aria-label="Örnek sorular">
          {SUGGESTIONS.map((q) => (
            <li key={q}>
              <button
                type="button"
                onClick={() => openAssistant(q)}
                className="flex min-h-12 w-full items-center justify-between gap-4 border hairline bg-surface px-4 py-3 text-left text-fg transition-colors hover:border-gilt"
              >
                <span>{q}</span>
                <span aria-hidden="true" className="text-gilt">→</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
