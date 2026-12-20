"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { useLocalize, useT } from "@/i18n/client";
import { ANALYTICS_ENABLED, CONSENT_EVENT, CONSENT_KEY, GA_ID, GTM_ID, track } from "@/lib/analytics";

type W = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };

/** Banner bu kadar ms gezindikten sonra açılır (ilk ekranı kapatmasın) */
const ASK_DELAY_MS = 15_000;

function gtagFn(w: W) {
  w.dataLayer ??= [];
  w.gtag ??= function gtag() {
    // eslint-disable-next-line prefer-rest-params
    w.dataLayer!.push(arguments);
  };
  return w.gtag;
}

/** Consent Mode: varsayılan izinler betikten ÖNCE dataLayer'a girmeli */
function load(granted: boolean) {
  const w = window as W;
  if (document.getElementById("kanca-analytics")) return;
  const gtag = gtagFn(w);
  gtag("consent", "default", {
    analytics_storage: granted ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    wait_for_update: 500,
  });
  const s = document.createElement("script");
  s.id = "kanca-analytics";
  s.async = true;
  if (GTM_ID) {
    w.dataLayer!.push({ "gtm.start": Date.now(), event: "gtm.js" });
    s.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  } else {
    gtag("js", new Date());
    gtag("config", GA_ID, { anonymize_ip: true });
    s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  }
  document.head.appendChild(s);
}

/**
 * Çerez onayı + ölçüm betiği (Consent Mode). Kararsız ziyaretçide betik çerezsiz modda yüklenir ve bant
 * 15 sn sonra açılır; "Reddet" demiş ziyaretçide hiçbir Google betiği yüklenmez. Telefon, WhatsApp ve e-posta
 * tıklamaları "contact_click" olayı olarak (yalnız kanal adı) ölçülür.
 */
export function Analytics() {
  const t = useT();
  const L = useLocalize();
  const [ask, setAsk] = useState(false);

  useEffect(() => {
    if (!ANALYTICS_ENABLED) return;
    const choice = localStorage.getItem(CONSENT_KEY);
    if (choice !== "denied") load(choice === "granted");
    // Band istemcide açılır (sunucuda localStorage yok); kararsız ziyaretçiye 15 sn gezindikten sonra sorulur
    const t = choice === "granted" || choice === "denied" ? 0 : window.setTimeout(() => setAsk(true), ASK_DELAY_MS);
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
    const w = window as W;
    if (document.getElementById("kanca-analytics")) {
      gtagFn(w)("consent", "update", { analytics_storage: granted ? "granted" : "denied" });
    } else if (granted) {
      load(true);
    }
  };

  return (
    <div role="dialog" aria-label={t("Çerez tercihleri")} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl bg-night p-5 text-base text-stone-700 shadow-2xl md:inset-x-auto md:start-6 md:mx-0 print:hidden">
      <p className="leading-relaxed">
        {t("Siteyi geliştirmek için ziyaret istatistiği (Google Analytics) kullanıyoruz. Onayınız olmadan çerez yazılmaz, yalnız anonim sayfa sinyali gönderilir. Ayrıntılar:")}{" "}
        <Link href={L("/cerez-politikasi/")} className="text-gilt underline underline-offset-4">
          {t("Çerez politikası")}
        </Link>
      </p>
      <div className="mt-4 flex gap-3">
        <button type="button" onClick={() => decide(true)} className="btn btn-gilt !px-5 !py-3">
          {t("Kabul et")}
        </button>
        <button type="button" onClick={() => decide(false)} className="btn btn-outline-light !px-5 !py-3">
          {t("Reddet")}
        </button>
      </div>
    </div>
  );
}

/** Footer'daki "Çerez tercihleri" bağlantısı: bandı yeniden açar. Ölçüm kapalıysa görünmez. */
export function CookieSettingsButton() {
  const t = useT();
  if (!ANALYTICS_ENABLED) return null;
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(CONSENT_EVENT))} className="hover:text-gilt">
      {t("Çerez tercihleri")}
    </button>
  );
}
