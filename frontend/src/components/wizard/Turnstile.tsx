"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

import { useLang, useT } from "@/i18n/client";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
  getResponse: (id: string) => string | undefined;
  isExpired: (id: string) => boolean;
};

/**
 * Gönderim anında belirteç ister. Geçerli belirteç varsa hemen döner; yoksa (ilk doğrulama sürüyor,
 * belirteç bir önceki gönderimde kullanıldı ya da süresi doldu) yenisini bekler. Cloudflare kullanıcıdan
 * kutuyu işaretlemesini isterse kutu görünür alana kaydırılır. Süre dolarsa null.
 */
export type TurnstileHandle = { getToken: (timeoutMs?: number) => Promise<string | null> };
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
  handleRef,
}: {
  action: string;
  onToken: (token: string | null) => void;
  onError: (message: string) => void;
  resetSignal: number;
  handleRef?: RefObject<TurnstileHandle | null>;
}) {
  const t = useT();
  const lang = useLang();
  const box = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const waiters = useRef<((token: string | null) => void)[]>([]);
  // Bekleyen getToken çağrılarını sonuçlandırır (yeni belirteç geldiğinde ya da bileşen kalkınca)
  const settle = useCallback((token: string | null) => {
    const list = waiters.current;
    waiters.current = [];
    for (const w of list) w(token);
  }, []);
  const cb = useRef({ onToken, onError, t });
  useEffect(() => {
    cb.current = { onToken, onError, t };
  });

  useEffect(() => {
    if (!handleRef) return;
    handleRef.current = {
      getToken: (timeoutMs = 20000) => {
        if (!TURNSTILE_SITE_KEY) return Promise.resolve(null);
        const ts = window.turnstile;
        const id = widgetId.current;
        if (ts && id) {
          const current = ts.getResponse(id);
          if (current && !ts.isExpired(id)) return Promise.resolve(current);
          if (ts.isExpired(id)) ts.reset(id);
        }
        return new Promise<string | null>((resolve) => {
          const timer = window.setTimeout(() => {
            waiters.current = waiters.current.filter((w) => w !== done);
            resolve(null);
          }, timeoutMs);
          const done = (token: string | null) => {
            window.clearTimeout(timer);
            resolve(token);
          };
          waiters.current.push(done);
        });
      },
    };
    return () => {
      handleRef.current = null;
      settle(null);
    };
  }, [handleRef, settle]);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    loadTurnstile()
      .then((ts) => {
        if (cancelled || !box.current || widgetId.current) return;
        widgetId.current = ts.render(box.current, {
          sitekey: TURNSTILE_SITE_KEY,
          action,
          language: lang,
          theme: "light",
          size: "flexible",
          appearance: "interaction-only",
          callback: (t: string) => {
            cb.current.onToken(t);
            settle(t);
          },
          // Cloudflare etkileşim isterse kutu görünür olsun (gönderim düğmesinden uzakta kalmasın)
          "before-interactive-callback": () => box.current?.scrollIntoView({ behavior: "smooth", block: "center" }),
          "expired-callback": () => cb.current.onToken(null),
          "timeout-callback": () => cb.current.onToken(null),
          "error-callback": () => {
            cb.current.onToken(null);
            settle(null);
            cb.current.onError(cb.current.t("Güvenlik doğrulaması yüklenemedi. Sayfayı yenileyip tekrar deneyin."));
            return true; // hatayı konsola atma, biz gösteriyoruz
          },
        });
      })
      .catch(() => cb.current.onError(cb.current.t("Güvenlik doğrulaması yüklenemedi. Reklam engelleyiciyi kapatıp tekrar deneyin.")));
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [action, settle, lang]);

  useEffect(() => {
    if (resetSignal && widgetId.current && window.turnstile) {
      cb.current.onToken(null);
      window.turnstile.reset(widgetId.current);
    }
  }, [resetSignal]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={box} className="min-h-0 sm:col-span-2" />;
}
