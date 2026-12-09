"use client";

import { useEffect, useRef } from "react";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loader: Promise<TurnstileApi> | null = null;

/** Betik yalnız bu bileşen ilk kez göründüğünde (sihirbazın son adımı) yüklenir; sayfa açılışını etkilemez. */
function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  loader ??= new Promise<TurnstileApi>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SCRIPT_SRC;
    s.async = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile")));
    s.onerror = () => {
      loader = null;
      s.remove();
      reject(new Error("turnstile"));
    };
    document.head.appendChild(s);
  });
  return loader;
}

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

/**
 * Cloudflare Turnstile. `interaction-only`: çoğu kullanıcı hiçbir şey görmez; şüpheli trafikte kutu belirir.
 * `resetSignal` her değiştiğinde widget yeni belirteç üretir (belirteçler tek kullanımlık).
 */
export function Turnstile({
  action,
  onToken,
  onError,
  resetSignal,
}: {
  action: string;
  onToken: (token: string | null) => void;
  onError: (message: string) => void;
  resetSignal: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const cb = useRef({ onToken, onError });
  useEffect(() => {
    cb.current = { onToken, onError };
  });

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    loadTurnstile()
      .then((ts) => {
        if (cancelled || !box.current || widgetId.current) return;
        widgetId.current = ts.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          language: "tr",
          theme: "light",
          size: "flexible",
          appearance: "interaction-only",
          callback: (t: string) => cb.current.onToken(t),
          "expired-callback": () => cb.current.onToken(null),
          "timeout-callback": () => cb.current.onToken(null),
          "error-callback": () => {
            cb.current.onToken(null);
            cb.current.onError("Güvenlik doğrulaması yüklenemedi. Sayfayı yenileyip tekrar deneyin.");
            return true; // hatayı konsola atma, biz gösteriyoruz
          },
        });
      })
      .catch(() => cb.current.onError("Güvenlik doğrulaması yüklenemedi. Reklam engelleyiciyi kapatıp tekrar deneyin."));
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [action]);

  useEffect(() => {
    if (resetSignal && widgetId.current && window.turnstile) {
      cb.current.onToken(null);
      window.turnstile.reset(widgetId.current);
    }
  }, [resetSignal]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={box} className="min-h-0 sm:col-span-2" />;
}
