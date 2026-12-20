import { RevealOnScroll } from "@/components/layout/RevealOnScroll";
import { getT } from "@/i18n/server";

/**
 * Sabit WhatsApp düğmesi. Mobilde sayfa biraz kaydırılınca belirir (açılış görselini kapatmasın). (rakip sitelerdeki hızlı iletişim). Numara yalnız panelde (Kurum bilgileri)
 * girilmişse görünür; JS yok, düz bağlantı.
 */
export async function WhatsAppButton({ number, brand }: { number: string; brand: string }) {
  const t = await getT();
  const digits = number.replace(/\D/g, "");
  if (!digits) return null;
  return (
    <RevealOnScroll>
    <a
      href={`https://wa.me/${digits}`}
      rel="noopener"
      target="_blank"
      aria-label={t("{brand} ile WhatsApp'tan yazışın (yeni sekmede açılır)", { brand })}
      className="group fixed bottom-5 end-5 z-40 flex h-14 w-14 items-center justify-center gap-3 border border-white/15 bg-night text-fg sm:w-40 shadow-[0_12px_40px_-12px_rgb(18_17_15/0.6)] transition-[opacity,transform,border-color] duration-300 hover:border-gilt group-data-[hidden]/reveal:pointer-events-none group-data-[hidden]/reveal:translate-y-4 group-data-[hidden]/reveal:opacity-0 md:bottom-8 md:end-8 md:group-data-[hidden]/reveal:pointer-events-auto md:group-data-[hidden]/reveal:translate-y-0 md:group-data-[hidden]/reveal:opacity-100"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" className="text-gilt" aria-hidden="true">
        <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-3-.2-.3a8.2 8.2 0 1 1 6.9 3.9Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
      </svg>
      <span className="eyebrow hidden !text-xs sm:inline">WhatsApp</span>
    </a>
    </RevealOnScroll>
  );
}
