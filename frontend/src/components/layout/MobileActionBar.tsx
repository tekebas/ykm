import Link from "next/link";

/**
 * Mobilde sabit alt şerit: Ara · WhatsApp · Ön analiz. Kentsel dönüşüm müşterisi çoğunlukla aramayı seçer;
 * reklamdan gelen ziyaretçi hangi sayfada olursa olsun tek dokunuşla ulaşsın. tel: ve wa.me tıklamaları
 * Analytics'te contact_click olayı olarak sayılır. Masaüstünde gizli (orada başlıkta CTA ve WhatsApp düğmesi var).
 */
export function MobileActionBar({ phone, whatsapp }: { phone: string; whatsapp: string }) {
  const tel = phone.replace(/[^\d+]/g, "");
  const wa = whatsapp.replace(/\D/g, "");
  const cell = "flex h-full flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium uppercase tracking-[0.14em]";
  return (
    <>
      {/* Şerit içeriği örtmesin */}
      <div className="h-16 md:hidden" aria-hidden="true" />
      <nav
        aria-label="Hızlı iletişim"
        className="fixed inset-x-0 bottom-0 z-40 flex h-16 border-t border-white/10 bg-night pb-[env(safe-area-inset-bottom)] text-[#ede7dc] md:hidden print:hidden"
      >
        {tel ? (
          <a href={`tel:${tel}`} className={cell}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-gilt" aria-hidden="true">
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
            </svg>
            Ara
          </a>
        ) : null}
        {wa ? (
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className={`${cell} border-l border-white/10`}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-gilt" aria-hidden="true">
              <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-3-.2-.3a8.2 8.2 0 1 1 6.9 3.9Z" />
            </svg>
            WhatsApp
          </a>
        ) : null}
        <Link href="/teklif-al/" className={`${cell} flex-[1.4] bg-gilt text-night`}>
          <span className="text-[15px] leading-none" aria-hidden="true">→</span>
          Ücretsiz ön analiz
        </Link>
      </nav>
    </>
  );
}
