"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ANALYTICS_ENABLED, CONSENT_EVENT, CONSENT_KEY, GA_ID, GTM_ID, track } from "@/lib/analytics";

type W = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

function load() {
  const w = window as W;
  if (document.getElementById("kanca-analytics")) return;
  w.dataLayer ??= [];
  const s = document.createElement("script");
  s.id = "kanca-analytics";
  s.async = true;
  if (GTM_ID) {
    w.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  } else {
    w.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
    w.gtag("js", new Date());
    w.gtag("config", GA_ID, { anonymize_ip: true });
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  }
  document.head.appendChild(s);
}

/**
 * Çerez onayı + ölçüm betiği. Onay yoksa hiçbir Google betiği yüklenmez. Telefon, WhatsApp ve e-posta
 * tıklamaları "contact_click" olayı olarak (yalnız kanal adı) ölçülür.
 */
export function Analytics() {
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    if (!ANALYTICS_ENABLED) return;
    const choice = localStorage.getItem(CONSENT_KEY);
    if (choice === "granted") load();
    // Band istemcide açılır (sunucuda localStorage yok); setState zamanlayıcıyla: efekt içinde zincirleme render olmasın
    const t = choice === "granted" || choice === "denied" ? 0 : window.setTimeout(() => setAsk(true), 0);
    const reopen = () => setAsk(true);
    window.addEventListener(CONSENT_EVENT, reopen);
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      const method = href.startsWith("tel:") ? "phone" : href.startsWith("mailto:") ? "email" : /wa\.me|whatsapp/.test(href) ? "whatsapp" : "";
      if (method) track("contact_click", { method });
    };
    document.addEventListener("click", onClick);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener(CONSENT_EVENT, reopen);
      document.removeEventListener("click", onClick);
    };
  }, []);

  if (!ANALYTICS_ENABLED || !ask) return null;

  const decide = (granted: boolean) => {
    localStorage.setItem(CONSENT_KEY, granted ? "granted" : "denied");
    setAsk(false);
    if (granted) load();
  };

  return (
    <div role="dialog" aria-label="Çerez tercihleri" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl bg-night p-5 text-[14px] text-[#cfc6b6] shadow-2xl md:inset-x-auto md:left-6 md:mx-0 print:hidden">
      <p className="leading-relaxed">
        Siteyi geliştirmek için ziyaret istatistiği (Google Analytics) kullanmak istiyoruz. Bu çerezler yalnız onayınızla
        çalışır. Ayrıntılar:{" "}
        <Link href="/cerez-politikasi/" className="text-gilt underline underline-offset-4">
          Çerez politikası
        </Link>
      </p>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={() => decide(true)} className="btn btn-gilt !px-5 !py-3">
          Kabul et
        </button>
        <button type="button" onClick={() => decide(false)} className="btn btn-outline-light !px-5 !py-3">
          Reddet
        </button>
      </div>
    </div>
  );
}

/** Footer'daki "Çerez tercihleri" bağlantısı: bandı yeniden açar. Ölçüm kapalıysa görünmez. */
export function CookieSettingsButton() {
  if (!ANALYTICS_ENABLED) return null;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(CONSENT_EVENT))} className="hover:text-gilt">
      Çerez tercihleri
    </button>
  );
}
