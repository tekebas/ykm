/**
 * Ölçüm (GA4 / Google Tag Manager). Kimlikler derleme anında gömülür:
 *   NEXT_PUBLIC_GTM_ID  (GTM-XXXX)  doluysa GTM yüklenir (GA4 etiketi GTM içinde kurulur)
 *   NEXT_PUBLIC_GA_ID   (G-XXXX)    GTM yoksa GA4 doğrudan (gtag.js) yüklenir
 * İkisi de boşsa hiçbir betik yüklenmez, çerez bandı da görünmez.
 * Google Consent Mode (gelişmiş): betik ilk ziyarette yüklenir ama analytics_storage "denied" başlar; onaydan önce
 * çerez yazılmaz, yalnız çerezsiz anonim sinyal gider. "Kabul et" → granted (çerezli ölçüm). "Reddet" seçen
 * ziyaretçide sonraki ziyaretlerde betik hiç yüklenmez. Reklam izinleri her zaman denied.
 */
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID ?? "";
export const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "";
export const ANALYTICS_ENABLED = Boolean(GTM_ID || GA_ID);
export const CONSENT_KEY = "kanca-cerez-onayi";
export const CONSENT_EVENT = "kanca:cerez-tercihleri";

type W = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

/** Olay gönderir. Kişisel veri (ad, telefon, ada/parsel) asla gönderilmez. */
export function track(event: string, params: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const w = window as W;
  (w.dataLayer ??= []).push({ event, ...params });
  // GTM yoksa GA4 doğrudan: dataLayer'daki {event} nesnelerini gtag okumaz, ayrıca gönder
  if (!GTM_ID && GA_ID && w.gtag) w.gtag("event", event, params);
}
